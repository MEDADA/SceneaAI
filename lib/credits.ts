import { generateContent } from "@/lib/model-gateway";
import { filterReferenceAssets, normalizeGenerationParams, resolveGenerationQuantity } from "@/lib/model-capabilities";
import { ensureModelsSeeded } from "@/lib/models";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export const DEMO_USER_ID = "demo-user";

type GenerateParams = {
  userId?: string;
  modelId: string;
  templateId?: string;
  prompt?: string;
  templateInput?: Record<string, string>;
  systemPrompt?: string;
  negativePrompt?: string;
  outputSchema?: string;
  defaultParams?: Record<string, unknown>;
  assetIds?: string[];
  quantity?: number;
  simulateFailure?: boolean;
  async?: boolean;
};

function toPrismaJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
}

function getAssetType(outputType?: string) {
  if (outputType === "image") return "IMAGE";
  if (outputType === "video") return "VIDEO";
  if (outputType === "audio") return "AUDIO";
  return "TEXT";
}

function getGatewayOutputUrls(gatewayResult: { outputUrl?: string; outputUrls?: string[] }, taskId: string) {
  const urls = Array.isArray(gatewayResult.outputUrls) ? gatewayResult.outputUrls.filter(Boolean) : [];
  if (urls.length) {
    return Array.from(new Set(urls));
  }

  return [gatewayResult.outputUrl || `task://${taskId}`];
}

async function refundFailedGenerationTask({
  userId,
  taskId,
  cost,
  errorMessage,
  output,
}: {
  userId: string;
  taskId: string;
  cost: number;
  errorMessage: string;
  output?: Record<string, unknown>;
}) {
  return prisma.$transaction(async (tx) => {
    const [existingRefund, currentUser] = await Promise.all([
      tx.creditTransaction.findFirst({
        where: { taskId, type: "REFUND" },
        select: { id: true },
      }),
      tx.user.findUnique({ where: { id: userId } }),
    ]);

    if (!currentUser) throw new Error("USER_NOT_FOUND");

    if (existingRefund) {
      const task = await tx.generationTask.update({
        where: { id: taskId },
        data: {
          status: "FAILED",
          errorMessage,
          ...(output ? { output: toPrismaJson(output) } : {}),
        },
      });

      return { task, balance: currentUser.credits, refunded: false };
    }

    const refundedUser = await tx.user.update({
      where: { id: userId },
      data: { credits: { increment: cost } },
    });
    const task = await tx.generationTask.update({
      where: { id: taskId },
      data: {
        status: "FAILED",
        errorMessage,
        ...(output ? { output: toPrismaJson(output) } : {}),
      },
    });

    await tx.creditTransaction.create({
      data: {
        userId,
        taskId,
        type: "REFUND",
        amount: cost,
        balanceAfter: refundedUser.credits,
        reason: "生成失败自动退款",
      },
    });

    return { task, balance: refundedUser.credits, refunded: true };
  });
}

export async function getOrCreateDemoUser() {
  return prisma.user.upsert({
    where: { id: DEMO_USER_ID },
    update: {},
    create: {
      id: DEMO_USER_ID,
      email: "demo@creator.local",
      name: "Aurorina",
      credits: 1256,
      role: "ADMIN",
    },
  });
}

export async function calculateCreditCost(modelId: string, quantity = 1) {
  await ensureModelsSeeded();

  const model = await prisma.model.findUnique({
    where: { id: modelId },
  });

  if (!model) {
    throw new Error("MODEL_NOT_FOUND");
  }

  if (model.status !== "ACTIVE") {
    throw new Error("MODEL_NOT_ACTIVE");
  }

  const safeQuantity = resolveGenerationQuantity(
    {
      type: model.type,
      inputTypes: model.inputTypes,
      capabilities: model.capabilities,
    },
    quantity,
  );

  return {
    model,
    quantity: safeQuantity,
    cost: model.pricePerUse * safeQuantity,
  };
}

export async function createGenerationTask(params: GenerateParams) {
  const userId = params.userId || DEMO_USER_ID;
  const assetIds = Array.isArray(params.assetIds) ? params.assetIds.filter(Boolean) : [];
  const rawInputAssets = assetIds.length
    ? await prisma.asset.findMany({
        where: {
          userId,
          id: { in: assetIds },
        },
        select: {
          id: true,
          type: true,
          url: true,
          name: true,
        },
      })
    : [];
  const { model, quantity, cost } = await calculateCreditCost(
    params.modelId,
    params.quantity,
  );
  const modelSource = {
    type: model.type,
    inputTypes: model.inputTypes,
    capabilities: model.capabilities,
  };
  const inputAssets = filterReferenceAssets(rawInputAssets, modelSource);
  const generationParams = normalizeGenerationParams(modelSource, {
    ...(params.defaultParams || {}),
    quantity,
    simulateFailure: params.simulateFailure,
  });

  const debitResult = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error("USER_NOT_FOUND");
    }

    if (user.credits < cost) {
      return {
        ok: false as const,
        reason: "INSUFFICIENT_CREDITS",
        balance: user.credits,
        cost,
        model,
      };
    }

    const debitedUser = await tx.user.update({
      where: { id: userId },
      data: { credits: { decrement: cost } },
    });

    const task = await tx.generationTask.create({
      data: {
        userId,
        modelId: model.id,
        templateId: params.templateId,
        status: "PROCESSING",
        input: toPrismaJson({
          prompt: params.prompt || "",
          templateInput: params.templateInput || {},
          systemPrompt: params.systemPrompt,
          negativePrompt: params.negativePrompt,
          outputSchema: params.outputSchema,
          defaultParams: generationParams,
          assetIds: inputAssets.map((asset) => asset.id),
          assets: inputAssets,
          quantity,
        }),
        creditsCost: cost,
      },
    });

    await tx.creditTransaction.create({
      data: {
        userId,
        taskId: task.id,
        type: "CONSUME",
        amount: -cost,
        balanceAfter: debitedUser.credits,
        reason: `生成任务扣费：${model.name}`,
      },
    });

    return {
      ok: true as const,
      task,
      balance: debitedUser.credits,
      cost,
      model,
    };
  });

  if (!debitResult.ok) {
    return debitResult;
  }

  const executeGeneration = async () => {
    let gatewayResult;

    try {
      gatewayResult = await generateContent({
        userId,
        taskId: debitResult.task.id,
        model: {
          id: model.id,
          name: model.name,
          type: model.type,
          provider: model.provider,
          providerModelId: model.providerModelId || undefined,
          outputType: model.outputType,
          pricePerUse: model.pricePerUse,
          inputTypes: model.inputTypes,
          capabilities: model.capabilities,
        },
        templateId: params.templateId,
        prompt: params.prompt,
        systemPrompt: params.systemPrompt,
        negativePrompt: params.negativePrompt,
        outputSchema: params.outputSchema,
        files: inputAssets.map((asset) => asset.url),
        params: generationParams,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "GENERATION_PROVIDER_FAILED";
      const refunded = await refundFailedGenerationTask({
        userId,
        taskId: debitResult.task.id,
        cost,
        errorMessage,
      });

      return {
        ok: false as const,
        reason: "GENERATION_FAILED",
        task: refunded.task,
        balance: refunded.balance,
        cost,
        model,
        gatewayResult: {
          taskId: debitResult.task.id,
          status: "failed" as const,
          outputType: model.outputType,
          provider: model.provider,
          modelId: model.id,
          errorMessage,
        },
      };
    }

    if (gatewayResult.status === "failed") {
      const refunded = await refundFailedGenerationTask({
        userId,
        taskId: debitResult.task.id,
        cost,
        errorMessage: gatewayResult.errorMessage || "生成失败，积分已自动退回。",
        output: {
          provider: gatewayResult.provider,
          modelId: gatewayResult.modelId,
        },
      });

      return {
        ok: false as const,
        reason: "GENERATION_FAILED",
        task: refunded.task,
        balance: refunded.balance,
        cost,
        model,
        gatewayResult,
      };
    }

    const completedTask = await prisma.$transaction(async (tx) => {
      const outputUrls = getGatewayOutputUrls(gatewayResult, debitResult.task.id);
      const task = await tx.generationTask.update({
        where: { id: debitResult.task.id },
        data: {
          status: "COMPLETED",
          output: toPrismaJson({
            type: gatewayResult.outputType,
            outputUrl: gatewayResult.outputUrl,
            outputUrls,
            outputText: gatewayResult.outputText,
            provider: gatewayResult.provider,
            modelId: gatewayResult.modelId,
            ...gatewayResult.output,
          }),
        },
      });

      await Promise.all(
        outputUrls.map((url, index) =>
          tx.asset.create({
            data: {
              userId,
              taskId: task.id,
              type: getAssetType(gatewayResult.outputType),
              source: "GENERATED",
              url,
              name: outputUrls.length > 1 ? `${model.name} output ${index + 1}` : `${model.name} output`,
              metadata: toPrismaJson({
                provider: gatewayResult.provider,
                modelId: gatewayResult.modelId,
                outputType: gatewayResult.outputType,
                previewText: gatewayResult.outputText,
                outputIndex: index,
              }),
            },
          }),
        ),
      );

      return task;
    });

    return {
      ok: true as const,
      task: completedTask,
      balance: debitResult.balance,
      cost,
      model,
      gatewayResult,
    };
  };

  if (params.async && model.type === "VIDEO") {
    void executeGeneration().catch(async (error) => {
      await refundFailedGenerationTask({
        userId,
        taskId: debitResult.task.id,
        cost,
        errorMessage: error instanceof Error ? error.message : "VIDEO_ASYNC_GENERATION_FAILED",
      });
    });

    return {
      ok: true as const,
      async: true as const,
      task: debitResult.task,
      balance: debitResult.balance,
      cost,
      model,
      gatewayResult: {
        taskId: debitResult.task.id,
        status: "processing",
        outputType: "video",
        provider: model.provider,
        modelId: model.id,
      },
    };
  }

  return executeGeneration();
}
