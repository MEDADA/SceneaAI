import { NextResponse } from "next/server";
import { DEMO_USER_ID, getOrCreateDemoUser } from "@/lib/credits";
import { listProjects, saveTaskAsProject } from "@/lib/projects";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId") || DEMO_USER_ID;

  if (userId === DEMO_USER_ID) {
    await getOrCreateDemoUser();
  }

  const projects = await listProjects(userId);

  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const userId = body.userId || DEMO_USER_ID;

  if (!body.taskId) {
    return NextResponse.json({ error: "TASK_ID_REQUIRED" }, { status: 400 });
  }

  if (userId === DEMO_USER_ID) {
    await getOrCreateDemoUser();
  }

  try {
    const result = await saveTaskAsProject({
      userId,
      taskId: body.taskId,
      title: body.title,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
