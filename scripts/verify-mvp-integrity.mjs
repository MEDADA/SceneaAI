import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const legacyBusinessModelIds = new Set([
  "text-xhs-title",
  "text-xhs-note",
  "text-ad-copy",
  "text-douyin-script",
  "text-product-selling-points",
  "video-storyboard",
  "voice-ad",
  "voice-story",
]);

const businessModelNamePatterns = [
  /小红书/,
  /广告投流/,
  /商品卖点/,
  /抖音短视频脚本/,
  /图片转视频/,
  /产品展示视频/,
  /短视频分镜/,
  /广告配音/,
  /情绪旁白/,
];

const requiredModels = [
  "volcengine-doubao-seed-1-6-flash",
  "volcengine-doubao-seed-1-6",
  "image-fast",
  "image-pro",
  "image-seedream-5-lite",
  "video-product",
  "volcengine-tts-meilinvyou",
  "volcengine-tts-yangguangqingnian",
];

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function asObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function fail(message, detail) {
  const suffix = detail ? `\n${JSON.stringify(detail, null, 2)}` : "";
  throw new Error(`${message}${suffix}`);
}

function assertModelBoundary(models) {
  const legacyModels = models.filter((model) => legacyBusinessModelIds.has(model.id));
  if (legacyModels.length) {
    fail("Legacy business-scene model ids still exist in Model table.", legacyModels.map((model) => model.id));
  }

  const businessNamedModels = models.filter((model) => businessModelNamePatterns.some((pattern) => pattern.test(model.name)));
  if (businessNamedModels.length) {
    fail(
      "Business-scene names must be templates, not models.",
      businessNamedModels.map((model) => ({ id: model.id, name: model.name })),
    );
  }
}

function assertRequiredModelData(models) {
  const byId = new Map(models.map((model) => [model.id, model]));
  const missing = requiredModels.filter((id) => !byId.has(id));
  if (missing.length) {
    fail("Required MVP models are missing.", missing);
  }

  const incomplete = models
    .filter((model) => model.status !== "DISABLED")
    .filter((model) => {
      const capabilities = asObject(model.capabilities);
      return (
        !model.provider ||
        !model.providerModelId ||
        !model.vendor ||
        !model.speed ||
        !model.quality ||
        !model.outputType ||
        !asArray(model.inputTypes).length ||
        !asArray(model.tags).length ||
        Object.keys(capabilities).length === 0 ||
        model.pricePerUse < 0 ||
        model.costPerUseCents < 0 ||
        model.minMarginPercent < 0
      );
    });

  if (incomplete.length) {
    fail(
      "Active or coming-soon models must have complete provider, display, pricing, and capability data.",
      incomplete.map((model) => ({ id: model.id, name: model.name })),
    );
  }
}

function assertModelCapabilities(models) {
  const issues = [];

  for (const model of models.filter((item) => item.status !== "DISABLED")) {
    const capabilities = asObject(model.capabilities);
    const maxQuantity = Number(capabilities.maxQuantity);

    if (!Number.isFinite(maxQuantity) || maxQuantity < 1) {
      issues.push({ id: model.id, issue: "maxQuantity is required and must be >= 1" });
    }

    if ((model.type === "IMAGE" || model.type === "VIDEO") && !asArray(capabilities.aspectRatios).length) {
      issues.push({ id: model.id, issue: "visual model needs aspectRatios" });
    }

    if (model.type === "VIDEO" && !asArray(capabilities.durationOptions).length) {
      issues.push({ id: model.id, issue: "video model needs durationOptions" });
    }

    if (model.type === "VOICE" && !asArray(capabilities.speedRatios).length) {
      issues.push({ id: model.id, issue: "voice model needs speedRatios" });
    }

    if (model.type === "TEXT" && !asArray(capabilities.lengthOptions).length) {
      issues.push({ id: model.id, issue: "text model needs lengthOptions" });
    }
  }

  if (issues.length) {
    fail("Model capability data is incomplete.", issues);
  }
}

function assertTemplateReferences(templates, models) {
  const modelIds = new Set(models.map((model) => model.id));
  const invalidTemplates = [];

  for (const template of templates) {
    const ids = new Set([
      template.defaultModelId,
      template.recommendedModelId,
      ...asArray(template.availableModelIds),
      ...asArray(template.recommendedModelIds),
    ].filter(Boolean));

    const missing = [...ids].filter((id) => !modelIds.has(id));
    if (missing.length) {
      invalidTemplates.push({ id: template.id, name: template.name, missing });
    }
  }

  if (invalidTemplates.length) {
    fail("Templates reference missing or legacy models.", invalidTemplates);
  }
}

async function main() {
  const [models, templates] = await Promise.all([
    prisma.model.findMany({ orderBy: [{ type: "asc" }, { id: "asc" }] }),
    prisma.template.findMany({ orderBy: [{ type: "asc" }, { id: "asc" }] }),
  ]);

  assertModelBoundary(models);
  assertRequiredModelData(models);
  assertModelCapabilities(models);
  assertTemplateReferences(templates, models);

  console.log(`MVP integrity check passed: ${models.length} models, ${templates.length} templates.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
