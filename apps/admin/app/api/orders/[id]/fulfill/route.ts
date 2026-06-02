import { NextResponse } from "next/server";
import { fulfillCreditOrder } from "@ai-generation-hub/database/orders";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const reason = String(body.reason || "").trim();
  if (reason.length < 4) return NextResponse.json({ ok: false, error: "OPERATION_REASON_TOO_SHORT" }, { status: 400 });

  try {
    const result = await fulfillCreditOrder({
      orderId: id,
      actorId: "local-admin",
      action: "ORDER_MANUAL_PAID",
      paymentProvider: "MANUAL",
      reason,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "ORDER_FULFILL_FAILED";
    const status = message === "ORDER_NOT_FOUND" ? 404 : 400;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
