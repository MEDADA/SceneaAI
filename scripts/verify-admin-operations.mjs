import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const WEB_URL = process.env.MVP_BASE_URL || "http://127.0.0.1:3000";
const ADMIN_URL = process.env.ADMIN_BASE_URL || "http://127.0.0.1:3001";
const TEST_USER_ID = "__admin_ops_user";
const TEST_MODEL_ID = "__admin_ops_mock_image";

function fail(message, detail) {
  const suffix = detail ? `\n${JSON.stringify(detail, null, 2)}` : "";
  throw new Error(`${message}${suffix}`);
}

async function requestJson(baseUrl, path, body, expectedStatus = 200) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (response.status !== expectedStatus) {
    fail(`Unexpected status for ${path}: expected ${expectedStatus}, got ${response.status}`, data);
  }
  return data;
}

async function cleanup() {
  const tasks = await prisma.generationTask.findMany({
    where: { userId: TEST_USER_ID },
    select: { id: true },
  });
  const taskIds = tasks.map((task) => task.id);

  await prisma.adminAuditLog.deleteMany({ where: { userId: TEST_USER_ID } });
  if (taskIds.length) {
    await prisma.generationTask.updateMany({
      where: { id: { in: taskIds } },
      data: { retryOfTaskId: null, projectId: null },
    });
    await prisma.creditTransaction.deleteMany({ where: { taskId: { in: taskIds } } });
    await prisma.asset.deleteMany({ where: { taskId: { in: taskIds } } });
    await prisma.generationTask.deleteMany({ where: { id: { in: taskIds } } });
  }
  await prisma.creditTransaction.deleteMany({ where: { userId: TEST_USER_ID } });
  await prisma.asset.deleteMany({ where: { userId: TEST_USER_ID } });
  await prisma.project.deleteMany({ where: { userId: TEST_USER_ID } });
  await prisma.model.deleteMany({ where: { id: TEST_MODEL_ID } });
  await prisma.user.deleteMany({ where: { id: TEST_USER_ID } });
}

async function seed() {
  await prisma.user.create({
    data: {
      id: TEST_USER_ID,
      email: "__admin_ops_user@creator.local",
      name: "Admin Ops Regression User",
      credits: 100,
    },
  });
  await prisma.model.create({
    data: {
      id: TEST_MODEL_ID,
      name: "Admin Ops Mock Image",
      type: "IMAGE",
      provider: "mock",
      providerModelId: "admin-ops-mock-image",
      vendor: "Local Mock",
      speed: "fast",
      quality: "standard",
      description: "Temporary model for admin operations regression.",
      pricePerUse: 2,
      costPerUseCents: 1,
      minMarginPercent: 0,
      inputTypes: ["text"],
      outputType: "image",
      capabilities: { maxQuantity: 1 },
      tags: ["regression"],
      status: "ACTIVE",
    },
  });
}

async function assertBalance(expected) {
  const user = await prisma.user.findUnique({ where: { id: TEST_USER_ID } });
  if (user?.credits !== expected) fail(`Expected balance ${expected}, got ${user?.credits}.`, user);
}

async function main() {
  await cleanup();
  await seed();

  try {
    const success = await requestJson(WEB_URL, "/api/generate", {
      userId: TEST_USER_ID,
      modelId: TEST_MODEL_ID,
      prompt: "admin ops success",
    });
    if (!success.ok || success.cost !== 2) fail("Successful generation did not charge 2 credits.", success);
    await assertBalance(98);

    const refund = await requestJson(ADMIN_URL, `/api/tasks/${success.task.id}/refund`, {
      reason: "回归测试人工退款",
    });
    if (!refund.ok || refund.balance !== 100) fail("Manual refund failed.", refund);
    await assertBalance(100);

    await requestJson(ADMIN_URL, `/api/tasks/${success.task.id}/refund`, {
      reason: "重复退款应被拦截",
    }, 409);
    await assertBalance(100);

    const partial = await requestJson(WEB_URL, "/api/generate", {
      userId: TEST_USER_ID,
      modelId: TEST_MODEL_ID,
      prompt: "admin ops partial refund",
    });
    await assertBalance(98);
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: TEST_USER_ID },
        data: { credits: { increment: 1 } },
      });
      await tx.creditTransaction.create({
        data: {
          userId: TEST_USER_ID,
          taskId: partial.task.id,
          type: "PARTIAL_REFUND",
          amount: 1,
          balanceAfter: user.credits,
          reason: "Regression partial refund",
        },
      });
    });
    await assertBalance(99);
    const remainingRefund = await requestJson(ADMIN_URL, `/api/tasks/${partial.task.id}/refund`, {
      reason: "回归测试剩余退款",
    });
    if (remainingRefund.transaction?.amount !== 1) fail("Manual refund should return only the remaining refundable credits.", remainingRefund);
    await assertBalance(100);

    await requestJson(ADMIN_URL, "/api/credits/adjust", {
      userId: TEST_USER_ID,
      amount: 7,
      reason: "回归测试增加积分",
    });
    await assertBalance(107);
    await requestJson(ADMIN_URL, "/api/credits/adjust", {
      userId: TEST_USER_ID,
      amount: -7,
      reason: "回归测试扣减积分",
    });
    await assertBalance(100);

    const failed = await requestJson(WEB_URL, "/api/generate", {
      userId: TEST_USER_ID,
      modelId: TEST_MODEL_ID,
      prompt: "admin ops simulated failure",
      simulateFailure: true,
    }, 500);
    if (failed.reason !== "GENERATION_FAILED") fail("Expected simulated failure.", failed);
    await assertBalance(100);

    const retry = await requestJson(ADMIN_URL, `/api/tasks/${failed.task.id}/retry`, {
      reason: "回归测试失败重试",
    });
    if (!retry.ok || !retry.retryTask?.id) fail("Failed task retry was not submitted.", retry);
    const retryTask = await prisma.generationTask.findUnique({ where: { id: retry.retryTask.id } });
    if (retryTask?.status !== "COMPLETED" || retryTask.retryOfTaskId !== failed.task.id) {
      fail("Retry task did not complete with source relation.", retryTask);
    }
    await assertBalance(98);

    await prisma.model.update({ where: { id: TEST_MODEL_ID }, data: { provider: "__missing_provider" } });
    const providerThrow = await requestJson(WEB_URL, "/api/generate", {
      userId: TEST_USER_ID,
      modelId: TEST_MODEL_ID,
      prompt: "provider throw should refund",
    }, 500);
    if (providerThrow.reason !== "GENERATION_FAILED") fail("Provider throw should be normalized to generation failure.", providerThrow);
    await assertBalance(98);

    const [audits, providerThrowRefunds] = await Promise.all([
      prisma.adminAuditLog.findMany({ where: { userId: TEST_USER_ID } }),
      prisma.creditTransaction.count({ where: { taskId: providerThrow.task.id, type: "REFUND" } }),
    ]);
    const actionCounts = audits.reduce((counts, audit) => {
      counts[audit.action] = (counts[audit.action] || 0) + 1;
      return counts;
    }, {});
    if (actionCounts.TASK_MANUAL_REFUND !== 2 || actionCounts.USER_CREDIT_ADJUST !== 2 || actionCounts.TASK_RETRY !== 1) {
      fail("Expected audit log actions were not written.", actionCounts);
    }
    if (providerThrowRefunds !== 1) fail("Provider exception should create exactly one refund.", { providerThrowRefunds });

    console.log("Admin operations check passed: manual refund, duplicate guard, credit adjustment, retry, audit log, provider exception refund.");
  } finally {
    await cleanup();
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
