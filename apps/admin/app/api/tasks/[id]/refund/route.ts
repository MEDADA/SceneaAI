import { NextResponse } from "next/server";
import { manuallyRefundTask } from "@/lib/admin-operations";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));

  try {
    const result = await manuallyRefundTask({ taskId: id, reason: body.reason });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "TASK_REFUND_FAILED";
    const status = message === "TASK_NOT_FOUND" ? 404 : message === "TASK_ALREADY_REFUNDED" ? 409 : 400;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
