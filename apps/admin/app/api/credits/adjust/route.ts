import { NextResponse } from "next/server";
import { adjustUserCredits } from "@/lib/admin-operations";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));

  try {
    const result = await adjustUserCredits({
      userId: String(body.userId || ""),
      amount: Number(body.amount),
      reason: body.reason,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "CREDIT_ADJUSTMENT_FAILED";
    const status = message === "USER_NOT_FOUND" ? 404 : 400;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
