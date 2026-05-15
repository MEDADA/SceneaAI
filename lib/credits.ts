import { prisma } from "@/lib/prisma";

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

  return prisma.$transaction(async (tx) => {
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

    if (params.simulateFailure) {
      const refundedUser = await tx.user.update({
        where: { id: userId },
        data: { credits: { increment: cost } },
      });

      const failedTask = await tx.generationTask.update({
        where: { id: task.id },
        data: {
          status: "FAILED",
          errorMessage: "模拟生成失败，积分已自动退回。",
        },
      });

      await tx.creditTransaction.create({
        data: {
          userId,
          taskId: task.id,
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
      };
    }

    const completedTask = await tx.generationTask.update({
      where: { id: task.id },
      data: {
        status: "COMPLETED",
        output: {
          type: model.outputType,
          title: `${model.name} 生成结果`,
          body: `已完成 ${model.name} 的 mock 生成，共消耗 ${cost} 积分。`,
        },
      },
    });

    return {
      ok: true as const,
      task: completedTask,
      balance: debitedUser.credits,
      cost,
      model,
    };
  });
}
