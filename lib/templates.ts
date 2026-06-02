import type { Prisma, Template as TemplateRecord } from "@prisma/client";
import { mockTemplates } from "@/lib/mock-data";
import { prisma } from "@/lib/prisma";
import type { CreatorTemplate } from "@/lib/types";

let templatesSeeded = false;

function toPrismaJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
}

function asArray<T>(value: Prisma.JsonValue, fallback: T[] = []) {
  return Array.isArray(value) ? (value as T[]) : fallback;
}

function asRecord(value: Prisma.JsonValue) {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function templateToPrisma(template: CreatorTemplate) {
  return {
    id: template.id,
    slug: template.slug,
    name: template.name,
    type: template.type,
    templateType: template.templateType,
    category: template.category,
    description: template.description,
    goal: template.goal,
    suitableScenes: toPrismaJson(template.suitableScenes),
    inputSchema: toPrismaJson(template.inputSchema),
    systemPrompt: template.systemPrompt,
    promptTemplate: template.promptTemplate,
    negativePrompt: template.negativePrompt,
    recommendedModelId: template.recommendedModelId,
    availableModelIds: toPrismaJson(template.availableModelIds),
    recommendedModelIds: toPrismaJson(template.recommendedModelIds),
    defaultModelId: template.defaultModelId,
    defaultParams: toPrismaJson(template.defaultParams),
    outputSchema: template.outputSchema,
    estimatedCredits: template.estimatedCredits,
    examples: toPrismaJson(template.examples),
    status: template.status,
    tags: toPrismaJson(template.tags),
  };
}

export function templateFromRecord(template: TemplateRecord): CreatorTemplate {
  return {
    id: template.id,
    slug: template.slug,
    name: template.name,
    type: template.type as CreatorTemplate["type"],
    templateType: template.templateType as CreatorTemplate["templateType"],
    category: template.category,
    description: template.description,
    goal: template.goal,
    suitableScenes: asArray<string>(template.suitableScenes),
    inputSchema: asArray<CreatorTemplate["inputSchema"][number]>(template.inputSchema),
    systemPrompt: template.systemPrompt,
    promptTemplate: template.promptTemplate,
    negativePrompt: template.negativePrompt || undefined,
    recommendedModelId: template.recommendedModelId || template.defaultModelId,
    availableModelIds: asArray<string>(template.availableModelIds || template.recommendedModelIds),
    recommendedModelIds: asArray<string>(template.availableModelIds || template.recommendedModelIds),
    defaultModelId: template.defaultModelId,
    defaultParams: asRecord(template.defaultParams),
    outputSchema: template.outputSchema,
    estimatedCredits: template.estimatedCredits,
    examples: asArray<CreatorTemplate["examples"][number]>(template.examples),
    status: template.status as CreatorTemplate["status"],
    tags: asArray<string>(template.tags),
  };
}

export async function ensureTemplatesSeeded() {
  if (templatesSeeded) {
    return;
  }

  const existingCount = await prisma.template.count();
  if (existingCount >= mockTemplates.length) {
    templatesSeeded = true;
    return;
  }

  for (const template of mockTemplates) {
    const data = templateToPrisma(template);
    await prisma.template.upsert({
      where: { id: template.id },
      update: data,
      create: data,
    });
  }

  templatesSeeded = true;
}

export async function listTemplates() {
  await ensureTemplatesSeeded();

  const templates = await prisma.template.findMany({
    where: { status: "ACTIVE" },
    orderBy: [{ estimatedCredits: "asc" }, { createdAt: "asc" }],
  });

  return templates.map(templateFromRecord);
}

export async function getTemplateBySlug(slug: string) {
  await ensureTemplatesSeeded();

  const template = await prisma.template.findFirst({
    where: {
      OR: [{ slug }, { id: slug }],
      status: "ACTIVE",
    },
  });

  return template ? templateFromRecord(template) : null;
}

export async function getTemplateCounts() {
  await ensureTemplatesSeeded();

  const [total, active, byType] = await Promise.all([
    prisma.template.count(),
    prisma.template.count({ where: { status: "ACTIVE" } }),
    prisma.template.groupBy({
      by: ["type"],
      _count: { _all: true },
    }),
  ]);

  return {
    total,
    active,
    byType: Object.fromEntries(byType.map((item) => [item.type, item._count._all])),
  };
}
