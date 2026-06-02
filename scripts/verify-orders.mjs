import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const WEB_URL = process.env.MVP_BASE_URL || "http://127.0.0.1:3000";
const ADMIN_URL = process.env.ADMIN_BASE_URL || "http://127.0.0.1:3001";
const DEMO_USER_ID = "demo-user";
const TEST_PACKAGE_ID = "starter-pack";
const orderIds = [];

function fail(message, detail) {
  const suffix = detail ? `\n${JSON.stringify(detail, null, 2)}` : "";
  throw new Error(`${message}${suffix}`);
}

async function requestJson(baseUrl, path, body, expectedStatus = 200) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const data = await response.json().catch(() => ({}));
  if (response.status !== expectedStatus) {
    fail(`Unexpected status for ${path}: expected ${expectedStatus}, got ${response.status}`, data);
  }
  return data;
}

async function createOrder() {
  const data = await requestJson(WEB_URL, "/api/orders", { packageId: TEST_PACKAGE_ID });
  if (!data.ok || !data.order?.id) fail("Order creation failed.", data);
  orderIds.push(data.order.id);
  return data.order;
}

async function assertBalance(expected) {
  const user = await prisma.user.findUnique({ where: { id: DEMO_USER_ID } });
  if (user?.credits !== expected) fail(`Expected demo balance ${expected}, got ${user?.credits}.`, user);
}

async function cleanup(startingCredits) {
  if (orderIds.length) {
    await prisma.adminAuditLog.deleteMany({
      where: {
        targetType: "CreditOrder",
        targetId: { in: orderIds },
      },
    });
    await prisma.creditTransaction.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.creditOrder.deleteMany({ where: { id: { in: orderIds } } });
  }
  if (typeof startingCredits === "number") {
    await prisma.user.update({
      where: { id: DEMO_USER_ID },
      data: { credits: startingCredits },
    });
  }
}

async function main() {
  const user = await prisma.user.findUnique({ where: { id: DEMO_USER_ID } });
  if (!user) fail("Demo user is missing.");
  const startingCredits = user.credits;

  try {
    const mockOrder = await createOrder();
    if (mockOrder.status !== "PENDING" || mockOrder.totalCredits !== 360) fail("Unexpected starter package order snapshot.", mockOrder);
    if (!mockOrder.expiresAt || new Date(mockOrder.expiresAt) <= new Date()) fail("New orders should have a future payment expiry.", mockOrder);
    const [mockPaidA, mockPaidB] = await Promise.all([
      requestJson(WEB_URL, `/api/orders/${mockOrder.id}/mock-pay`),
      requestJson(WEB_URL, `/api/orders/${mockOrder.id}/mock-pay`),
    ]);
    const fulfilledMockPayments = [mockPaidA, mockPaidB].filter((item) => item.fulfilled);
    if (fulfilledMockPayments.length !== 1) fail("Concurrent mock payments should fulfill exactly once.", { mockPaidA, mockPaidB });
    await assertBalance(startingCredits + 360);
    const duplicateMockPaid = await requestJson(WEB_URL, `/api/orders/${mockOrder.id}/mock-pay`);
    if (duplicateMockPaid.fulfilled !== false) fail("Duplicate mock payment should be idempotent.", duplicateMockPaid);
    await assertBalance(startingCredits + 360);

    const manualOrder = await createOrder();
    const manualPaid = await requestJson(ADMIN_URL, `/api/orders/${manualOrder.id}/fulfill`, {
      reason: "回归测试人工确认",
    });
    if (!manualPaid.fulfilled || manualPaid.balance !== startingCredits + 720) fail("Manual order fulfillment failed.", manualPaid);
    await assertBalance(startingCredits + 720);
    const duplicateManualPaid = await requestJson(ADMIN_URL, `/api/orders/${manualOrder.id}/fulfill`, {
      reason: "回归测试重复确认",
    });
    if (duplicateManualPaid.fulfilled !== false) fail("Duplicate manual fulfillment should be idempotent.", duplicateManualPaid);
    await assertBalance(startingCredits + 720);

    const cancelledOrder = await createOrder();
    const cancelled = await requestJson(ADMIN_URL, `/api/orders/${cancelledOrder.id}/cancel`, {
      reason: "回归测试取消订单",
    });
    if (cancelled.order?.status !== "CANCELLED") fail("Order cancellation failed.", cancelled);
    await requestJson(ADMIN_URL, `/api/orders/${cancelledOrder.id}/fulfill`, {
      reason: "取消订单不可到账",
    }, 400);
    await assertBalance(startingCredits + 720);

    const expiredOrder = await createOrder();
    await prisma.creditOrder.update({
      where: { id: expiredOrder.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    const expiredPayment = await requestJson(WEB_URL, `/api/orders/${expiredOrder.id}/mock-pay`, {}, 400);
    if (expiredPayment.error !== "ORDER_EXPIRED") fail("Expired order should reject payment.", expiredPayment);
    const storedExpiredOrder = await prisma.creditOrder.findUnique({ where: { id: expiredOrder.id } });
    if (storedExpiredOrder?.status !== "EXPIRED" || !storedExpiredOrder.expiredAt) fail("Expired order state was not persisted.", storedExpiredOrder);
    await assertBalance(startingCredits + 720);

    const [topUps, audits] = await Promise.all([
      prisma.creditTransaction.findMany({ where: { orderId: { in: orderIds }, type: "TOP_UP" } }),
      prisma.adminAuditLog.findMany({ where: { targetType: "CreditOrder", targetId: { in: orderIds } } }),
    ]);
    if (topUps.length !== 2 || topUps.some((item) => item.amount !== 360)) fail("Expected exactly two top-up transactions.", topUps);
    const actionCounts = audits.reduce((counts, audit) => {
      counts[audit.action] = (counts[audit.action] || 0) + 1;
      return counts;
    }, {});
    if (actionCounts.ORDER_MOCK_PAID !== 1 || actionCounts.ORDER_MANUAL_PAID !== 1 || actionCounts.ORDER_CANCELLED !== 1) {
      fail("Expected payment audit log actions were not written.", actionCounts);
    }

    console.log("Order flow check passed: create, expiry, mock pay, manual fulfill, cancel, idempotent top-up, audit log.");
  } finally {
    await cleanup(startingCredits);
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
