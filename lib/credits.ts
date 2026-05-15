import { prisma } from "@/lib/prisma";
import { generateContent } from "@/lib/model-gateway";

export const DEMO_USER_ID = "demo-user";

type GenerateParams = {
  userId?: string;
  modelId: string;
  templateId?: string;
  prompt?: string;
  quantity?: number;
  quality?: string;
  simulateFailure?: boolean;
};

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

export async function calculateCreditCost(modelId: string, quantity = 1, quality = "标准") {
  const model = await prisma.model.findUnique({
    where: { id: modelId },
  });

  if (!model) {
    throw new Error("MODEL_NOT_FOUND");
  }

  if (model.status !== "ACTIVE") {
    throw new Error("MODEL_NOT_ACTIVE");
  }

  const safeQuantity = Math.max(1, Math.min(Number(quantity) || 1, 8));
  const qualityMultiplier = quality === "高清" ? 4 : 2;

  return {
    model,
    quantity: safeQuantity,
    cost: model.pricePerUse * safeQuantity * qualityMultiplier,
  };
}

export async function createGenerationTask(params: GenerateParams) {
  const userId = params.userId || DEMO_USER_ID;
  const { model, quantity, cost } = await calculateCreditCost(
    params.modelId,
    params.quantity,
    params.quality,
  );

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
        input: {
          prompt: params.prompt || "",
          quantity,
          quality: params.quality || "标准",
        },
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

  const gatewayResult = await generateContent({
    userId,
    taskId: debitResult.task.id,
    model: {
      id: model.id,
      name: model.name,
      type: model.type,
      provider: model.provider,
      outputType: model.outputType,
      pricePerUse: model.pricePerUse,
    },
    templateId: params.templateId,
    prompt: params.prompt,
    params: {
      quantity,
      quality: params.quality || "标准",
      simulateFailure: params.simulateFailure,
    },
  });

  if (gatewayResult.status === "failed") {
    return prisma.$transaction(async (tx) => {
      const refundedUser = await tx.user.update({
        where: { id: userId },
        data: { credits: { increment: cost } },
      });

      const failedTask = await tx.generationTask.update({
        where: { id: debitResult.task.id },
        data: {
          status: "FAILED",
          errorMessage: gatewayResult.errorMessage || "生成失败，积分已自动退回。",
          output: {
            provider: gatewayResult.provider,
            modelId: gatewayResult.modelId,
          },
        },
      });

      await tx.creditTransaction.create({
        data: {
          userId,
          taskId: debitResult.task.id,
          type: "REFUND",
          amount: cost,
          balanceAfter: refundedUser.credits,
          reason: "生成失败自动退款",
        },
      });

      return {
        ok: false as const,
        reason: "GENERATION_FAILED",
        task: failedTask,
        balance: refundedUser.credits,
        cost,
        model,
        gatewayResult,
      };
    });
  }

  const completedTask = await prisma.generationTask.update({
    where: { id: debitResult.task.id },
    data: {
      status: "COMPLETED",
      output: {
        type: gatewayResult.outputType,
        outputUrl: gatewayResult.outputUrl,
        outputText: gatewayResult.outputText,
        provider: gatewayResult.provider,
        modelId: gatewayResult.modelId,
        ...gatewayResult.output,
      },
    },
  });

  return {
    ok: true as const,
    task: completedTask,
    balance: debitResult.balance,
    cost,
    model,
    gatewayResult,
  };
}
