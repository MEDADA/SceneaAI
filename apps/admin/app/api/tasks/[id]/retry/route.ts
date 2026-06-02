import { NextResponse } from "next/server";
import { retryFailedTask } from "@/lib/admin-operations";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));

  try {
    const result = await retryFailedTask({ taskId: id, reason: body.reason });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "TASK_RETRY_FAILED";
    const status = message === "TASK_NOT_FOUND" ? 404 : message === "TASK_RETRY_ALREADY_PROCESSING" ? 409 : 400;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
