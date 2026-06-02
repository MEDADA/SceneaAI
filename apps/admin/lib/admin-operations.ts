import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const MAX_ABSOLUTE_CREDIT_ADJUSTMENT = 100_000;
const WEB_APP_BASE_URL = process.env.WEB_APP_BASE_URL || "http://127.0.0.1:3000";

function toPrismaJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function stringArray(value: unknown) {
  return Array.isArray(value) ? value.map(String).filter(Boolean) : [];
}

function requiredReason(value: unknown) {
  const reason = String(value || "").trim();
  if (reason.length < 4) throw new Error("OPERATION_REASON_TOO_SHORT");
  return reason;
}

export async function manuallyRefundTask({
  taskId,
  reason,
  actorId = "local-admin",
}: {
  taskId: string;
  reason: string;
  actorId?: string;
}) {
  const safeReason = requiredReason(reason);

  return prisma.$transaction(async (tx) => {
    const task = await tx.generationTask.findUnique({
      where: { id: taskId },
      include: {
        user: true,
        transactions: {
          where: { type: { in: ["REFUND", "PARTIAL_REFUND"] } },
          select: { id: true, amount: true },
        },
      },
    });

    if (!task) throw new Error("TASK_NOT_FOUND");
    const refundedCredits = task.transactions.reduce((sum, transaction) => sum + Math.max(0, transaction.amount), 0);
    const refundableCredits = Math.max(0, task.creditsCost - refundedCredits);
    if (refundableCredits <= 0) throw new Error("TASK_ALREADY_REFUNDED");

    const user = await tx.user.update({
      where: { id: task.userId },
      data: { credits: { increment: refundableCredits } },
    });
    const transaction = await tx.creditTransaction.create({
      data: {
        userId: task.userId,
        taskId: task.id,
        type: "REFUND",
        amount: refundableCredits,
        balanceAfter: user.credits,
        reason: `人工退款：${safeReason}`,
      },
    });
    const auditLog = await tx.adminAuditLog.create({
      data: {
        actorId,
        action: "TASK_MANUAL_REFUND",
        targetType: "GenerationTask",
        targetId: task.id,
        userId: task.userId,
        taskId: task.id,
        reason: safeReason,
        metadata: toPrismaJson({
          credits: refundableCredits,
          refundedCreditsBeforeOperation: refundedCredits,
          transactionId: transaction.id,
          previousBalance: task.user.credits,
          nextBalance: user.credits,
        }),
      },
    });

    return { taskId: task.id, transaction, auditLog, balance: user.credits };
  });
}

export async function adjustUserCredits({
  userId,
  amount,
  reason,
  actorId = "local-admin",
}: {
  userId: string;
  amount: number;
  reason: string;
  actorId?: string;
}) {
  const safeReason = requiredReason(reason);
  const safeAmount = Number(amount);
  if (!Number.isInteger(safeAmount) || safeAmount === 0 || Math.abs(safeAmount) > MAX_ABSOLUTE_CREDIT_ADJUSTMENT) {
    throw new Error("CREDIT_ADJUSTMENT_INVALID");
  }

  return prisma.$transaction(async (tx) => {
    const currentUser = await tx.user.findUnique({ where: { id: userId } });
    if (!currentUser) throw new Error("USER_NOT_FOUND");
    if (currentUser.credits + safeAmount < 0) throw new Error("INSUFFICIENT_CREDITS");

    const user = await tx.user.update({
      where: { id: userId },
      data: { credits: { increment: safeAmount } },
    });
    const transaction = await tx.creditTransaction.create({
      data: {
        userId,
        type: "ADMIN_ADJUST",
        amount: safeAmount,
        balanceAfter: user.credits,
        reason: `后台调整：${safeReason}`,
      },
    });
    const auditLog = await tx.adminAuditLog.create({
      data: {
        actorId,
        action: "USER_CREDIT_ADJUST",
        targetType: "User",
        targetId: userId,
        userId,
        reason: safeReason,
        metadata: toPrismaJson({
          amount: safeAmount,
          transactionId: transaction.id,
          previousBalance: currentUser.credits,
          nextBalance: user.credits,
        }),
      },
    });

    return { user, transaction, auditLog };
  });
}

export async function retryFailedTask({
  taskId,
  reason,
  actorId = "local-admin",
}: {
  taskId: string;
  reason: string;
  actorId?: string;
}) {
  const safeReason = requiredReason(reason);
  const task = await prisma.generationTask.findUnique({
    where: { id: taskId },
    include: {
      model: { select: { type: true } },
      retries: {
        where: { status: { in: ["PENDING", "PROCESSING"] } },
        select: { id: true },
      },
    },
  });

  if (!task) throw new Error("TASK_NOT_FOUND");
  if (task.status !== "FAILED") throw new Error("TASK_NOT_FAILED");
  if (task.retries.length) throw new Error("TASK_RETRY_ALREADY_PROCESSING");

  const input = asRecord(task.input);
  const defaultParams = { ...asRecord(input.defaultParams) };
  delete defaultParams.simulateFailure;
  const response = await fetch(`${WEB_APP_BASE_URL}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: task.userId,
      modelId: task.modelId,
      templateId: task.templateId,
      prompt: String(input.prompt || ""),
      templateInput: asRecord(input.templateInput),
      systemPrompt: input.systemPrompt,
      negativePrompt: input.negativePrompt,
      outputSchema: input.outputSchema,
      defaultParams,
      assetIds: stringArray(input.assetIds),
      quantity: Number(input.quantity) || 1,
      async: task.model.type === "VIDEO",
    }),
  });
  const result = await response.json().catch(() => ({}));

  if (!response.ok || !result.task?.id) {
    throw new Error(result.reason || result.error || "TASK_RETRY_DISPATCH_FAILED");
  }

  const retryTask = await prisma.generationTask.update({
    where: { id: result.task.id },
    data: { retryOfTaskId: task.id },
  });
  const auditLog = await prisma.adminAuditLog.create({
    data: {
      actorId,
      action: "TASK_RETRY",
      targetType: "GenerationTask",
      targetId: task.id,
      userId: task.userId,
      taskId: task.id,
      reason: safeReason,
      metadata: toPrismaJson({
        retryTaskId: retryTask.id,
        modelId: task.modelId,
        chargedCredits: retryTask.creditsCost,
      }),
    },
  });

  return { originalTaskId: task.id, retryTask, auditLog };
}
