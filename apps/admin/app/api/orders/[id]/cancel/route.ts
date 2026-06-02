import { NextResponse } from "next/server";
import { cancelCreditOrder } from "@ai-generation-hub/database/orders";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const reason = String(body.reason || "").trim();
  if (reason.length < 4) return NextResponse.json({ ok: false, error: "OPERATION_REASON_TOO_SHORT" }, { status: 400 });

  try {
    const order = await cancelCreditOrder({ orderId: id, actorId: "local-admin", reason });
    return NextResponse.json({ ok: true, order });
  } catch (error) {
    const message = error instanceof Error ? error.message : "ORDER_CANCEL_FAILED";
    const status = message === "ORDER_NOT_FOUND" ? 404 : 400;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
