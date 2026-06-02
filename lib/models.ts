import type { Model as ModelRecord, Prisma } from "@prisma/client";
import { mockModels } from "@/lib/mock-data";
import { prisma } from "@/lib/prisma";
import type { CreatorModel } from "@/lib/types";

let modelsSeeded = false;

function toPrismaJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
}

function asArray(value: Prisma.JsonValue) {
  return Array.isArray(value) ? (value as string[]) : [];
}

function asCapabilities(value: Prisma.JsonValue | null): CreatorModel["capabilities"] | undefined {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as CreatorModel["capabilities"];
  }

  return undefined;
}

function modelToPrisma(model: CreatorModel) {
  return {
    id: model.id,
    name: model.name,
    type: model.type,
    provider: model.provider,
    providerModelId: model.providerModelId,
    vendor: model.vendor,
    speed: model.speed,
    quality: model.quality,
    description: model.description,
    pricePerUse: model.pricePerUse,
    costPerUseCents: model.costPerUseCents ?? 0,
    minMarginPercent: model.minMarginPercent ?? 35,
    pricingNotes: model.pricingNotes,
    inputTypes: toPrismaJson(model.inputTypes),
    outputType: model.outputType,
    capabilities: toPrismaJson(model.capabilities || {}),
    tags: toPrismaJson(model.tags),
    status: model.status,
    isHot: Boolean(model.isHot),
    isRecommended: Boolean(model.isRecommended),
  };
}

function hasTextIssue(value: string | null | undefined) {
  return !value || value.includes("�") || value.includes("??");
}

function needsJsonBackfill(value: Prisma.JsonValue | null) {
  if (!value) return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.keys(value).length === 0;
  return false;
}

function buildBackfillData(
  existing: {
    name: string;
    providerModelId: string | null;
    vendor: string | null;
    speed: string | null;
    quality: string | null;
    costPerUseCents: number;
    minMarginPercent: number;
    pricingNotes: string | null;
    capabilities: Prisma.JsonValue | null;
    tags: Prisma.JsonValue;
  },
  data: ReturnType<typeof modelToPrisma>,
) {
  const updates: Partial<ReturnType<typeof modelToPrisma>> = {};

  if (hasTextIssue(existing.name)) updates.name = data.name;
  if (!existing.providerModelId || existing.providerModelId === "doubao-seedream-4-0") {
    updates.providerModelId = data.providerModelId;
  }
  if (hasTextIssue(existing.vendor)) updates.vendor = data.vendor;
  if (!existing.speed) updates.speed = data.speed;
  if (!existing.quality) updates.quality = data.quality;
  if (existing.costPerUseCents <= 0 && data.costPerUseCents > 0) updates.costPerUseCents = data.costPerUseCents;
  if (existing.minMarginPercent === 35 && data.minMarginPercent !== 35) updates.minMarginPercent = data.minMarginPercent;
  if (!existing.pricingNotes && data.pricingNotes) updates.pricingNotes = data.pricingNotes;
  if (needsJsonBackfill(existing.capabilities)) updates.capabilities = data.capabilities;
  if (needsJsonBackfill(existing.tags) || JSON.stringify(existing.tags).includes("??")) updates.tags = data.tags;

  return updates;
}

export function modelFromRecord(model: ModelRecord): CreatorModel {
  return {
    id: model.id,
    name: model.name,
    type: model.type as CreatorModel["type"],
    provider: model.provider,
    providerModelId: model.providerModelId || undefined,
    vendor: model.vendor || model.provider,
    description: model.description || "",
    pricePerUse: model.pricePerUse,
    costPerUseCents: model.costPerUseCents,
    minMarginPercent: model.minMarginPercent,
    pricingNotes: model.pricingNotes || undefined,
    speed: (model.speed || "标准") as CreatorModel["speed"],
    quality: (model.quality || "标准") as CreatorModel["quality"],
    inputTypes: asArray(model.inputTypes),
    outputType: model.outputType as CreatorModel["outputType"],
    capabilities: asCapabilities(model.capabilities),
    tags: asArray(model.tags),
    status: model.status as CreatorModel["status"],
    isHot: model.isHot,
    isRecommended: model.isRecommended,
  };
}

export async function ensureModelsSeeded() {
  if (modelsSeeded) {
    return;
  }

  for (const model of mockModels) {
    const data = modelToPrisma(model);
    const existing = await prisma.model.findUnique({
      where: { id: model.id },
      select: {
        id: true,
        name: true,
        providerModelId: true,
        vendor: true,
        speed: true,
        quality: true,
        costPerUseCents: true,
        minMarginPercent: true,
        pricingNotes: true,
        capabilities: true,
        tags: true,
      },
    });

    if (!existing) {
      await prisma.model.create({ data });
      continue;
    }

    const updates = buildBackfillData(existing, data);
    if (Object.keys(updates).length) {
      await prisma.model.update({
        where: { id: model.id },
        data: updates,
      });
    }
  }

  modelsSeeded = true;
}

export async function listModels() {
  await ensureModelsSeeded();

  const models = await prisma.model.findMany({
    where: {
      status: {
        not: "DISABLED",
      },
    },
    orderBy: [{ isRecommended: "desc" }, { isHot: "desc" }, { pricePerUse: "asc" }],
  });

  return models.map(modelFromRecord);
}

export async function getModelCounts() {
  await ensureModelsSeeded();

  const visibleWhere = { status: { not: "DISABLED" } };
  const [total, active, comingSoon, recommended, byType] = await Promise.all([
    prisma.model.count({ where: visibleWhere }),
    prisma.model.count({ where: { status: "ACTIVE" } }),
    prisma.model.count({ where: { status: "COMING_SOON" } }),
    prisma.model.count({ where: { ...visibleWhere, isRecommended: true } }),
    prisma.model.groupBy({
      by: ["type"],
      where: visibleWhere,
      _count: { _all: true },
    }),
  ]);

  return {
    total,
    active,
    comingSoon,
    recommended,
    byType: Object.fromEntries(byType.map((item) => [item.type, item._count._all])),
  };
}
