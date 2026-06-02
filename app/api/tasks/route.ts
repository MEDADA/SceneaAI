import { NextResponse } from "next/server";
import { DEMO_USER_ID, getOrCreateDemoUser } from "@/lib/credits";
import { getTemplateById } from "@/lib/mock-data";
import { prisma } from "@/lib/prisma";

const creatorTypes = new Set(["TEXT", "IMAGE", "VIDEO", "VOICE"]);

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function toOutputType(value: string) {
  if (value === "image" || value === "video" || value === "audio" || value === "text") {
    return value;
  }

  return "text";
}

function outputUrlsFromOutput(output: Record<string, unknown>) {
  return Array.isArray(output.outputUrls) ? output.outputUrls.map(String).filter(Boolean) : [];
}

function buildDisplayPrompt(input: Record<string, unknown>, templateId?: string | null) {
  const template = getTemplateById(templateId);

  if (!template) {
    return String(input.prompt || "");
  }

  const values = asRecord(input.templateInput);
  const fields = template.inputSchema
    .map((field) => {
      const value = String(values[field.name] || "").trim();
      return value ? `${field.label}：${value}` : "";
    })
    .filter(Boolean);

  return [`使用模板：${template.name}`, ...fields].join("\n");
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId") || DEMO_USER_ID;
  const type = searchParams.get("type");
  const limit = Math.min(Number(searchParams.get("limit") || 8), 20);

  if (userId === DEMO_USER_ID) {
    await getOrCreateDemoUser();
  }

  const tasks = await prisma.generationTask.findMany({
    where: {
      userId,
      ...(type && creatorTypes.has(type) ? { model: { type } } : {}),
    },
    include: {
      model: true,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: limit,
  });

  return NextResponse.json({
    tasks: tasks.reverse().map((task) => {
      const input = asRecord(task.input);
      const output = asRecord(task.output);

      return {
        id: task.id,
        projectId: task.projectId,
        type: task.model.type,
        status: task.status,
        prompt: buildDisplayPrompt(input, task.templateId),
        outputText: String(output.outputText || output.body || ""),
        outputUrl: String(output.outputUrl || ""),
        outputUrls: outputUrlsFromOutput(output),
        quantity: Math.max(1, Number(input.quantity) || outputUrlsFromOutput(output).length || 1),
        outputType: toOutputType(String(output.type || task.model.outputType)),
        errorMessage: task.errorMessage,
        modelName: task.model.name,
        createdAt: task.createdAt.toISOString(),
      };
    }),
  });
}
