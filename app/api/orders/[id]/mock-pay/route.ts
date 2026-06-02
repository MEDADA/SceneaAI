import { NextResponse } from "next/server";
import { fulfillCreditOrder } from "@ai-generation-hub/database/orders";
import { DEMO_USER_ID } from "@/lib/credits";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: Context) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ ok: false, error: "MOCK_PAYMENT_DISABLED" }, { status: 403 });
  }

  const { id } = await context.params;
  const order = await prisma.creditOrder.findFirst({
    where: { id, userId: DEMO_USER_ID },
    select: { id: true },
  });
  if (!order) return NextResponse.json({ ok: false, error: "ORDER_NOT_FOUND" }, { status: 404 });

  try {
    const result = await fulfillCreditOrder({
      orderId: order.id,
      actorId: DEMO_USER_ID,
      action: "ORDER_MOCK_PAID",
      paymentProvider: "MOCK",
      externalPaymentId: `mock_${order.id}`,
      reason: "本地开发环境模拟支付到账",
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "ORDER_MOCK_PAY_FAILED";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
