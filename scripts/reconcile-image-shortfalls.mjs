import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const shouldApply = process.argv.includes("--apply");

function asRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function outputCount(output) {
  const value = asRecord(output);
  if (Array.isArray(value.outputUrls) && value.outputUrls.filter(Boolean).length) {
    return value.outputUrls.filter(Boolean).length;
  }
  return value.outputUrl ? 1 : 0;
}

function isPersistedVolcengineOutput(output) {
  const value = asRecord(output);
  return typeof value.outputUrl === "string" && value.outputUrl.startsWith("/uploads/");
}

try {
  const tasks = await prisma.generationTask.findMany({
    where: {
      status: "COMPLETED",
      model: {
        type: "IMAGE",
        provider: "volcengine-ark-image",
      },
    },
    include: {
      transactions: {
        where: { type: "PARTIAL_REFUND" },
        select: { id: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });
  const shortfalls = tasks
    .map((task) => {
      const input = asRecord(task.input);
      const requested = Math.max(1, Number(input.quantity) || 1);
      const delivered = outputCount(task.output);
      const unitCredits = task.creditsCost / requested;
      const refundCredits = Math.round(unitCredits * Math.max(0, requested - delivered));
      return { task, requested, delivered, unitCredits, refundCredits, isPersistedOutput: isPersistedVolcengineOutput(task.output) };
    })
    .filter(({ task, requested, delivered, refundCredits, isPersistedOutput }) =>
      requested > delivered &&
      delivered > 0 &&
      refundCredits > 0 &&
      isPersistedOutput &&
      task.transactions.length === 0,
    );

  if (!shortfalls.length) {
    console.log("No unreconciled Volcengine image shortfalls found.");
  } else if (!shouldApply) {
    console.log("Volcengine image shortfalls found. Re-run with --apply to refund:");
    for (const item of shortfalls) {
      console.log(`- ${item.task.id}: ${item.delivered}/${item.requested} delivered, refund ${item.refundCredits} credits.`);
    }
  } else {
    for (const item of shortfalls) {
      await prisma.$transaction(async (tx) => {
        const existing = await tx.creditTransaction.findFirst({
          where: { taskId: item.task.id, type: "PARTIAL_REFUND" },
          select: { id: true },
        });
        if (existing) return;

        const user = await tx.user.update({
          where: { id: item.task.userId },
          data: { credits: { increment: item.refundCredits } },
        });
        const transaction = await tx.creditTransaction.create({
          data: {
            userId: item.task.userId,
            taskId: item.task.id,
            type: "PARTIAL_REFUND",
            amount: item.refundCredits,
            balanceAfter: user.credits,
            reason: `历史图片少图补偿：实际返回 ${item.delivered}/${item.requested} 张`,
          },
        });
        await tx.adminAuditLog.create({
          data: {
            action: "IMAGE_OUTPUT_SHORTFALL_REFUND",
            targetType: "GenerationTask",
            targetId: item.task.id,
            userId: item.task.userId,
            taskId: item.task.id,
            reason: "历史火山图片任务返回数量少于用户选择数量，按未交付张数补偿积分。",
            metadata: {
              requested: item.requested,
              delivered: item.delivered,
              unitCredits: item.unitCredits,
              refundCredits: item.refundCredits,
              transactionId: transaction.id,
            },
          },
        });
      });
      console.log(`Refunded ${item.refundCredits} credits for ${item.task.id} (${item.delivered}/${item.requested} delivered).`);
    }
  }
} finally {
  await prisma.$disconnect();
}
