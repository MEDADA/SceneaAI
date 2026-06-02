import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const BASE_URL = process.env.MVP_BASE_URL || "http://127.0.0.1:3000";
const DEMO_USER_ID = "demo-user";
const TEST_MODEL_ID = "__mvp-flow-mock-image";
const TEST_PREFIX = "__mvp_flow__";

function fail(message, detail) {
  const suffix = detail ? `\n${JSON.stringify(detail, null, 2)}` : "";
  throw new Error(`${message}${suffix}`);
}

async function requestJson(path, body, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok && !options.allowErrorStatus) {
    fail(`Request failed: ${path}`, { status: response.status, data });
  }

  return data;
}

async function ensureDemoUser() {
  return prisma.user.upsert({
    where: { id: DEMO_USER_ID },
    update: {},
    create: {
      id: DEMO_USER_ID,
      email: "demo@creator.local",
      name: "Aurorina",
      credits: 1256,
      role: "ADMIN",
    },
  });
}

async function createMockModel() {
  await prisma.model.upsert({
    where: { id: TEST_MODEL_ID },
    update: {
      name: "MVP Flow Mock Image Model",
      type: "IMAGE",
      provider: "mock",
      providerModelId: "mock-image-v1",
      vendor: "Local Mock",
      speed: "快",
      quality: "标准",
      description: "Temporary model used by scripts/verify-mvp-flow.mjs.",
      pricePerUse: 2,
      costPerUseCents: 0,
      minMarginPercent: 0,
      pricingNotes: "Local regression only.",
      inputTypes: ["text", "image"],
      outputType: "image",
      capabilities: {
        enabledControls: {
          aspectRatio: true,
          referenceImage: true,
          quantity: true,
        },
        aspectRatios: ["1:1", "16:9"],
        qualityOptions: ["标准"],
        supportsReferenceImage: true,
        acceptedAssetTypes: ["IMAGE"],
        maxReferenceAssets: 1,
        maxQuantity: 3,
        outputSizes: {
          "1:1": "1024x1024",
          "16:9": "1792x1024",
        },
      },
      tags: ["regression", "mock"],
      status: "ACTIVE",
      isHot: false,
      isRecommended: false,
    },
    create: {
      id: TEST_MODEL_ID,
      name: "MVP Flow Mock Image Model",
      type: "IMAGE",
      provider: "mock",
      providerModelId: "mock-image-v1",
      vendor: "Local Mock",
      speed: "快",
      quality: "标准",
      description: "Temporary model used by scripts/verify-mvp-flow.mjs.",
      pricePerUse: 2,
      costPerUseCents: 0,
      minMarginPercent: 0,
      pricingNotes: "Local regression only.",
      inputTypes: ["text", "image"],
      outputType: "image",
      capabilities: {
        enabledControls: {
          aspectRatio: true,
          referenceImage: true,
          quantity: true,
        },
        aspectRatios: ["1:1", "16:9"],
        qualityOptions: ["标准"],
        supportsReferenceImage: true,
        acceptedAssetTypes: ["IMAGE"],
        maxReferenceAssets: 1,
        maxQuantity: 3,
        outputSizes: {
          "1:1": "1024x1024",
          "16:9": "1792x1024",
        },
      },
      tags: ["regression", "mock"],
      status: "ACTIVE",
      isHot: false,
      isRecommended: false,
    },
  });
}

async function cleanup(startingCredits) {
  const tasks = await prisma.generationTask.findMany({
    where: { modelId: TEST_MODEL_ID },
    select: { id: true },
  });
  const taskIds = tasks.map((task) => task.id);

  if (taskIds.length) {
    await prisma.generationTask.updateMany({
      where: { id: { in: taskIds } },
      data: { projectId: null },
    });
    await prisma.creditTransaction.deleteMany({ where: { taskId: { in: taskIds } } });
    await prisma.asset.deleteMany({ where: { taskId: { in: taskIds } } });
    await prisma.project.deleteMany({ where: { userId: DEMO_USER_ID, title: { startsWith: TEST_PREFIX } } });
    await prisma.generationTask.deleteMany({ where: { id: { in: taskIds } } });
  }

  await prisma.model.deleteMany({ where: { id: TEST_MODEL_ID } });

  if (typeof startingCredits === "number") {
    await prisma.user.update({
      where: { id: DEMO_USER_ID },
      data: { credits: startingCredits },
    });
  }
}

function assertSuccessGeneration(data) {
  if (!data.ok) {
    fail("Successful generation returned ok=false.", data);
  }

  if (data.cost !== 6) {
    fail("Successful generation should charge maxQuantity 3 * price 2.", data);
  }

  if (data.gatewayResult?.outputType !== "image") {
    fail("Successful generation should return image output.", data.gatewayResult);
  }

  if (!Array.isArray(data.gatewayResult?.outputUrls) || data.gatewayResult.outputUrls.length !== 3) {
    fail("Successful generation should produce 3 image outputs after quantity clamp.", data.gatewayResult);
  }
}

async function assertDatabaseSideEffects(successTaskId, failureTaskId, startingCredits) {
  const [successTask, failureTask, generatedAssets, successConsumes, failureRefunds, user] = await Promise.all([
    prisma.generationTask.findUnique({ where: { id: successTaskId }, include: { project: true } }),
    prisma.generationTask.findUnique({ where: { id: failureTaskId } }),
    prisma.asset.count({ where: { taskId: successTaskId, source: "GENERATED", type: "IMAGE" } }),
    prisma.creditTransaction.findMany({ where: { taskId: successTaskId, type: "CONSUME" } }),
    prisma.creditTransaction.findMany({ where: { taskId: failureTaskId, type: "REFUND" } }),
    prisma.user.findUnique({ where: { id: DEMO_USER_ID } }),
  ]);

  if (successTask?.status !== "COMPLETED") {
    fail("Success task should be completed.", successTask);
  }

  if (!successTask.projectId) {
    fail("Success task should be saved as a project.", successTask);
  }

  if (generatedAssets !== 3) {
    fail("Success task should create one asset per image output.", { generatedAssets });
  }

  if (successConsumes.length !== 1 || successConsumes[0].amount !== -6) {
    fail("Success task should create one consume transaction.", successConsumes);
  }

  if (failureTask?.status !== "FAILED") {
    fail("Failure task should be failed.", failureTask);
  }

  if (failureRefunds.length !== 1 || failureRefunds[0].amount !== 6) {
    fail("Failure task should create one refund transaction.", failureRefunds);
  }

  if (user?.credits !== startingCredits - 6) {
    fail("Only the successful generation should remain charged.", {
      startingCredits,
      currentCredits: user?.credits,
    });
  }
}

async function main() {
  const user = await ensureDemoUser();
  const startingCredits = user.credits;

  try {
    await cleanup(startingCredits);
    await createMockModel();

    const estimate = await requestJson("/api/credits/estimate", {
      modelId: TEST_MODEL_ID,
      quantity: 99,
    });

    if (estimate.quantity !== 3 || estimate.cost !== 6) {
      fail("Credit estimate should clamp quantity to model maxQuantity.", estimate);
    }

    const success = await requestJson("/api/generate", {
      modelId: TEST_MODEL_ID,
      prompt: `${TEST_PREFIX} successful generation`,
      quantity: 99,
      defaultParams: { ratio: "3:4" },
    });
    assertSuccessGeneration(success);

    const project = await requestJson("/api/projects", {
      taskId: success.task.id,
      title: `${TEST_PREFIX} saved project`,
    });

    if (!project.ok || !project.project?.id) {
      fail("Generated task should be saveable as a project.", project);
    }

    const failure = await requestJson(
      "/api/generate",
      {
        modelId: TEST_MODEL_ID,
        prompt: `${TEST_PREFIX} simulated failure`,
        quantity: 99,
        simulateFailure: true,
      },
      { allowErrorStatus: true },
    );

    if (failure.ok !== false || failure.reason !== "GENERATION_FAILED") {
      fail("Simulated failure should return GENERATION_FAILED.", failure);
    }

    await assertDatabaseSideEffects(success.task.id, failure.task.id, startingCredits);
    console.log("MVP mock flow check passed: estimate, generation, assets, project save, refund.");
  } finally {
    await cleanup(startingCredits);
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
