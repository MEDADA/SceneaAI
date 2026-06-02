import { NextResponse } from "next/server";
import { createCreditOrder, expirePendingCreditOrders } from "@ai-generation-hub/database/orders";
import { DEMO_USER_ID, getOrCreateDemoUser } from "@/lib/credits";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  void request;
  await getOrCreateDemoUser();
  await expirePendingCreditOrders({ userId: DEMO_USER_ID });

  const orders = await prisma.creditOrder.findMany({
    where: { userId: DEMO_USER_ID },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  await getOrCreateDemoUser();

  try {
    const order = await createCreditOrder({
      userId: DEMO_USER_ID,
      packageId: String(body.packageId || ""),
      paymentProvider: "MOCK",
    });
    return NextResponse.json({ ok: true, order });
  } catch (error) {
    const message = error instanceof Error ? error.message : "ORDER_CREATE_FAILED";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
