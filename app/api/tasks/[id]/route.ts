import { NextResponse } from "next/server";
import { DEMO_USER_ID, getOrCreateDemoUser } from "@/lib/credits";
import { prisma } from "@/lib/prisma";

type Context = {
  params: Promise<{ id: string }>;
};

function asOutput(value: unknown) {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function asInput(value: unknown) {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function outputUrlsFromOutput(output: Record<string, unknown>) {
  return Array.isArray(output.outputUrls) ? output.outputUrls.map(String).filter(Boolean) : [];
}

export async function GET(_request: Request, context: Context) {
  const { id } = await context.params;
  await getOrCreateDemoUser();

  const task = await prisma.generationTask.findFirst({
    where: {
      id,
      userId: DEMO_USER_ID,
    },
    include: {
      model: {
        select: {
          id: true,
          name: true,
          type: true,
          outputType: true,
        },
      },
      project: {
        select: {
          id: true,
        },
      },
    },
  });

  if (!task) {
    return NextResponse.json({ error: "TASK_NOT_FOUND" }, { status: 404 });
  }

  const output = asOutput(task.output);
  const input = asInput(task.input);

  return NextResponse.json({
    task: {
      id: task.id,
      status: task.status,
      type: task.model.type,
      modelId: task.model.id,
      modelName: task.model.name,
      errorMessage: task.errorMessage,
      outputType: String(output.type || task.model.outputType || "text"),
      outputUrl: String(output.outputUrl || ""),
      outputUrls: outputUrlsFromOutput(output),
      quantity: Math.max(1, Number(input.quantity) || outputUrlsFromOutput(output).length || 1),
      outputText: String(output.outputText || ""),
      output,
      projectId: task.project?.id ?? null,
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
    },
  });
}
