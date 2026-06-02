import { prisma } from "./prisma";

export const ORDER_STATUS = {
  PENDING: "PENDING",
  PAID: "PAID",
  FULFILLED: "FULFILLED",
  CANCELLED: "CANCELLED",
  EXPIRED: "EXPIRED",
} as const;

export const ORDER_PAYMENT_WINDOW_MINUTES = 30;

type FulfillCreditOrderOptions = {
  orderId: string;
  actorId: string;
  action: "ORDER_MOCK_PAID" | "ORDER_MANUAL_PAID" | "ORDER_PAYMENT_CALLBACK";
  paymentProvider: string;
  externalPaymentId?: string;
  reason: string;
};

export async function createCreditOrder({
  userId,
  packageId,
  paymentProvider = "MOCK",
}: {
  userId: string;
  packageId: string;
  paymentProvider?: string;
}) {
  const pricingPackage = await prisma.pricingPackage.findFirst({
    where: {
      id: packageId,
      status: "ACTIVE",
      priceCents: { gt: 0 },
    },
  });

  if (!pricingPackage) throw new Error("PRICING_PACKAGE_NOT_PURCHASABLE");
  const totalCredits = pricingPackage.credits + pricingPackage.bonusCredits;
  if (totalCredits <= 0) throw new Error("PRICING_PACKAGE_HAS_NO_CREDITS");
  const expiresAt = new Date(Date.now() + ORDER_PAYMENT_WINDOW_MINUTES * 60 * 1000);

  return prisma.creditOrder.create({
    data: {
      userId,
      packageId: pricingPackage.id,
      packageName: pricingPackage.name,
      paymentProvider,
      amountCents: pricingPackage.priceCents,
      currency: pricingPackage.currency,
      baseCredits: pricingPackage.credits,
      bonusCredits: pricingPackage.bonusCredits,
      totalCredits,
      expiresAt,
    },
  });
}

export async function expirePendingCreditOrders({
  orderId,
  userId,
  now = new Date(),
}: {
  orderId?: string;
  userId?: string;
  now?: Date;
} = {}) {
  return prisma.creditOrder.updateMany({
    where: {
      ...(orderId ? { id: orderId } : {}),
      ...(userId ? { userId } : {}),
      status: ORDER_STATUS.PENDING,
      fulfilledAt: null,
      expiresAt: { lte: now },
    },
    data: {
      status: ORDER_STATUS.EXPIRED,
      expiredAt: now,
    },
  });
}

export async function fulfillCreditOrder({
  orderId,
  actorId,
  action,
  paymentProvider,
  externalPaymentId,
  reason,
}: FulfillCreditOrderOptions) {
  await expirePendingCreditOrders({ orderId });

  return prisma.$transaction(async (tx) => {
    const order = await tx.creditOrder.findUnique({ where: { id: orderId } });
    if (!order) throw new Error("ORDER_NOT_FOUND");
    if (order.status === ORDER_STATUS.CANCELLED) throw new Error("ORDER_CANCELLED");
    if (order.status === ORDER_STATUS.EXPIRED || (!order.paidAt && order.expiresAt <= new Date())) throw new Error("ORDER_EXPIRED");
    if (order.fulfilledAt) {
      return {
        order,
        balance: (await tx.user.findUniqueOrThrow({ where: { id: order.userId } })).credits,
        fulfilled: false,
      };
    }

    const now = new Date();
    const claimed = await tx.creditOrder.updateMany({
      where: {
        id: order.id,
        fulfilledAt: null,
        status: { notIn: [ORDER_STATUS.CANCELLED, ORDER_STATUS.EXPIRED] },
        expiresAt: { gt: now },
      },
      data: {
        status: ORDER_STATUS.PAID,
        paymentProvider,
        externalPaymentId: externalPaymentId || order.externalPaymentId,
        paidAt: order.paidAt || now,
      },
    });
    if (!claimed.count) {
      const currentOrder = await tx.creditOrder.findUniqueOrThrow({ where: { id: order.id } });
      return {
        order: currentOrder,
        balance: (await tx.user.findUniqueOrThrow({ where: { id: order.userId } })).credits,
        fulfilled: false,
      };
    }

    const user = await tx.user.update({
      where: { id: order.userId },
      data: { credits: { increment: order.totalCredits } },
    });
    const fulfilledOrder = await tx.creditOrder.update({
      where: { id: order.id },
      data: {
        status: ORDER_STATUS.FULFILLED,
        fulfilledAt: now,
      },
    });
    const transaction = await tx.creditTransaction.create({
      data: {
        userId: order.userId,
        orderId: order.id,
        type: "TOP_UP",
        amount: order.totalCredits,
        balanceAfter: user.credits,
        reason: `套餐购买到账：${order.packageName}`,
      },
    });
    await tx.adminAuditLog.create({
      data: {
        actorId,
        action,
        targetType: "CreditOrder",
        targetId: order.id,
        userId: order.userId,
        reason,
        metadata: {
          packageId: order.packageId,
          packageName: order.packageName,
          amountCents: order.amountCents,
          totalCredits: order.totalCredits,
          transactionId: transaction.id,
          paymentProvider,
          externalPaymentId: externalPaymentId || null,
        },
      },
    });

    return { order: fulfilledOrder, transaction, balance: user.credits, fulfilled: true };
  });
}

export async function cancelCreditOrder({
  orderId,
  actorId,
  reason,
}: {
  orderId: string;
  actorId: string;
  reason: string;
}) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.creditOrder.findUnique({ where: { id: orderId } });
    if (!order) throw new Error("ORDER_NOT_FOUND");
    if (order.fulfilledAt) throw new Error("ORDER_ALREADY_FULFILLED");
    if (order.status === ORDER_STATUS.EXPIRED) return order;
    if (order.status === ORDER_STATUS.CANCELLED) return order;

    const cancelledOrder = await tx.creditOrder.update({
      where: { id: order.id },
      data: { status: ORDER_STATUS.CANCELLED, cancelledAt: new Date() },
    });
    await tx.adminAuditLog.create({
      data: {
        actorId,
        action: "ORDER_CANCELLED",
        targetType: "CreditOrder",
        targetId: order.id,
        userId: order.userId,
        reason,
      },
    });
    return cancelledOrder;
  });
}
