import { prisma } from "@/lib/prisma";
import { calculateModelPricing, calculatePricingFloor } from "@ai-generation-hub/database/pricing";
import { expirePendingCreditOrders } from "@ai-generation-hub/database/orders";

function jsonArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function jsonObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

const legacyBusinessModelIds = [
  "text-xhs-title",
  "text-xhs-note",
  "text-ad-copy",
  "text-douyin-script",
  "text-product-selling-points",
];

export async function getAdminOverview() {
  const [users, activeModels, templates, tasks, assets, projects, orders, recentTasks, recentTransactions] = await Promise.all([
    prisma.user.count(),
    prisma.model.count({ where: { NOT: { status: "DISABLED" } } }),
    prisma.template.count({ where: { status: "ACTIVE" } }),
    prisma.generationTask.count(),
    prisma.asset.count(),
    prisma.project.count(),
    prisma.creditOrder.count(),
    prisma.generationTask.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        user: { select: { name: true, email: true } },
        model: { select: { name: true, type: true, provider: true } },
      },
    }),
    prisma.creditTransaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        user: { select: { name: true, email: true, credits: true } },
        task: { select: { status: true, modelId: true } },
      },
    }),
  ]);

  return {
    stats: { users, activeModels, templates, tasks, assets, projects, orders },
    recentTasks,
    recentTransactions,
  };
}

export async function getAdminModels() {
  const [models, pricingPackages] = await Promise.all([
    prisma.model.findMany({
      where: { id: { notIn: legacyBusinessModelIds } },
      orderBy: [{ type: "asc" }, { isRecommended: "desc" }, { createdAt: "desc" }],
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    }),
    prisma.pricingPackage.findMany({
      where: { status: "ACTIVE", priceCents: { gt: 0 } },
      select: { id: true, status: true, priceCents: true, credits: true, bonusCredits: true },
    }),
  ]);

  const pricingFloorCentsPerCredit = calculatePricingFloor(pricingPackages);

  return {
    pricingFloorCentsPerCredit,
    models: models.map((model) => {
      const pricing = calculateModelPricing({
        costPerUseCents: model.costPerUseCents,
        minMarginPercent: model.minMarginPercent,
        pricePerUse: model.pricePerUse,
        pricingFloorCentsPerCredit,
      });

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
        costPerUseCents: model.costPerUseCents,
        minMarginPercent: model.minMarginPercent,
        pricingNotes: model.pricingNotes,
        suggestedPricePerUse: pricing.suggestedPricePerUse,
        grossMarginPercent: pricing.grossMarginPercent,
        pricingStatus: pricing.pricingStatus,
        inputTypes: jsonArray(model.inputTypes),
        outputType: model.outputType,
        capabilities: jsonObject(model.capabilities),
        tags: jsonArray(model.tags),
        status: model.status,
        isHot: model.isHot,
        isRecommended: model.isRecommended,
        taskCount: model._count.tasks,
        createdAt: model.createdAt.toISOString(),
        updatedAt: model.updatedAt.toISOString(),
      };
    }),
  };
}

export async function getAdminTemplates() {
  const [templates, models] = await Promise.all([
    prisma.template.findMany({
      orderBy: [{ type: "asc" }, { updatedAt: "desc" }],
    }),
    prisma.model.findMany({
      select: { id: true, name: true, provider: true, type: true },
    }),
  ]);
  const modelMap = new Map(models.map((model) => [model.id, model]));

  return templates.map((template) => {
    const recommendedModelId = template.recommendedModelId || template.defaultModelId;
    const availableModelIds = jsonArray(template.availableModelIds ?? template.recommendedModelIds);
    const recommendedModel = recommendedModelId ? modelMap.get(recommendedModelId) : undefined;

    return {
      id: template.id,
      slug: template.slug,
      name: template.name,
      type: template.type,
      templateType: template.templateType,
      category: template.category,
      description: template.description,
      goal: template.goal,
      suitableScenes: jsonArray(template.suitableScenes),
      inputSchema: template.inputSchema,
      systemPrompt: template.systemPrompt,
      promptTemplate: template.promptTemplate,
      negativePrompt: template.negativePrompt,
      recommendedModelId,
      recommendedModelName: recommendedModel?.name ?? recommendedModelId ?? "-",
      availableModelIds,
      availableModelNames: availableModelIds.map((id) => modelMap.get(id)?.name ?? id),
      defaultParams: template.defaultParams,
      outputSchema: template.outputSchema,
      estimatedCredits: template.estimatedCredits,
      examples: template.examples,
      status: template.status,
      tags: jsonArray(template.tags),
      createdAt: template.createdAt.toISOString(),
      updatedAt: template.updatedAt.toISOString(),
    };
  });
}

function taskJsonObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function outputUrlsFromOutput(output: Record<string, unknown>) {
  return Array.isArray(output.outputUrls) ? output.outputUrls.map(String).filter(Boolean) : [];
}

export async function getAdminTasks() {
  const tasks = await prisma.generationTask.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          credits: true,
        },
      },
      model: {
        select: {
          id: true,
          name: true,
          type: true,
          provider: true,
          providerModelId: true,
          pricePerUse: true,
        },
      },
      project: {
        select: {
          id: true,
          title: true,
        },
      },
      _count: {
        select: {
          assets: true,
          transactions: true,
          retries: true,
        },
      },
      transactions: {
        where: { type: { in: ["REFUND", "PARTIAL_REFUND"] } },
        select: { id: true, amount: true },
      },
    },
  });

  return tasks.map((task) => {
    const input = taskJsonObject(task.input);
    const output = taskJsonObject(task.output);

    return {
      id: task.id,
      userId: task.userId,
      userName: task.user.name || task.user.email || task.user.id,
      userEmail: task.user.email,
      userCredits: task.user.credits,
      modelId: task.modelId,
      modelName: task.model.name,
      modelType: task.model.type,
      provider: task.model.provider,
      providerModelId: task.model.providerModelId,
      pricePerUse: task.model.pricePerUse,
      templateId: task.templateId,
      projectId: task.projectId,
      projectTitle: task.project?.title ?? null,
      status: task.status,
      creditsCost: task.creditsCost,
      errorMessage: task.errorMessage,
      prompt: String(input.prompt || ""),
      input,
      output,
      outputText: String(output.outputText || output.body || ""),
      outputUrl: String(output.outputUrl || ""),
      outputUrls: outputUrlsFromOutput(output),
      assetCount: task._count.assets,
      transactionCount: task._count.transactions,
      retryOfTaskId: task.retryOfTaskId,
      retryCount: task._count.retries,
      refundedCredits: task.transactions.reduce((sum, transaction) => sum + Math.max(0, transaction.amount), 0),
      refundableCredits: Math.max(0, task.creditsCost - task.transactions.reduce((sum, transaction) => sum + Math.max(0, transaction.amount), 0)),
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
    };
  });
}

export async function getAdminUsers() {
  const users = await prisma.user.findMany({
    orderBy: [{ createdAt: "desc" }],
    include: {
      _count: {
        select: {
          tasks: true,
          projects: true,
          assets: true,
          transactions: true,
          auditLogs: true,
        },
      },
    },
  });

  return users.map((user) => ({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    credits: user.credits,
    taskCount: user._count.tasks,
    projectCount: user._count.projects,
    assetCount: user._count.assets,
    transactionCount: user._count.transactions,
    auditLogCount: user._count.auditLogs,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  }));
}

export async function getAdminAuditLogs() {
  const logs = await prisma.adminAuditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 300,
    include: {
      user: { select: { id: true, name: true, email: true } },
      task: { select: { id: true, status: true, modelId: true } },
    },
  });

  return logs.map((log) => ({
    id: log.id,
    actorId: log.actorId,
    action: log.action,
    targetType: log.targetType,
    targetId: log.targetId,
    userId: log.userId,
    userName: log.user?.name || log.user?.email || log.userId,
    taskId: log.taskId,
    taskStatus: log.task?.status ?? null,
    taskModelId: log.task?.modelId ?? null,
    reason: log.reason,
    metadata: taskJsonObject(log.metadata),
    createdAt: log.createdAt.toISOString(),
  }));
}

export async function getAdminOrders() {
  await expirePendingCreditOrders();

  const orders = await prisma.creditOrder.findMany({
    orderBy: { createdAt: "desc" },
    take: 300,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          credits: true,
        },
      },
      _count: {
        select: { transactions: true },
      },
    },
  });

  return orders.map((order) => ({
    id: order.id,
    userId: order.userId,
    userName: order.user.name || order.user.email || order.user.id,
    userEmail: order.user.email,
    userCredits: order.user.credits,
    packageId: order.packageId,
    packageName: order.packageName,
    status: order.status,
    paymentProvider: order.paymentProvider,
    externalPaymentId: order.externalPaymentId,
    amountCents: order.amountCents,
    currency: order.currency,
    baseCredits: order.baseCredits,
    bonusCredits: order.bonusCredits,
    totalCredits: order.totalCredits,
    transactionCount: order._count.transactions,
    paidAt: order.paidAt?.toISOString() ?? null,
    fulfilledAt: order.fulfilledAt?.toISOString() ?? null,
    cancelledAt: order.cancelledAt?.toISOString() ?? null,
    expiresAt: order.expiresAt.toISOString(),
    expiredAt: order.expiredAt?.toISOString() ?? null,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  }));
}

export async function getAdminCreditTransactions() {
  const transactions = await prisma.creditTransaction.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          credits: true,
        },
      },
      task: {
        select: {
          id: true,
          status: true,
          modelId: true,
          templateId: true,
          creditsCost: true,
          errorMessage: true,
          createdAt: true,
          model: {
            select: {
              name: true,
              type: true,
              provider: true,
            },
          },
        },
      },
    },
  });

  return transactions.map((transaction) => ({
    id: transaction.id,
    userId: transaction.userId,
    userName: transaction.user.name || transaction.user.email || transaction.user.id,
    userEmail: transaction.user.email,
    userCredits: transaction.user.credits,
    taskId: transaction.taskId,
    taskStatus: transaction.task?.status ?? null,
    taskModelId: transaction.task?.modelId ?? null,
    taskModelName: transaction.task?.model.name ?? null,
    taskModelType: transaction.task?.model.type ?? null,
    taskProvider: transaction.task?.model.provider ?? null,
    taskTemplateId: transaction.task?.templateId ?? null,
    taskCreditsCost: transaction.task?.creditsCost ?? null,
    taskErrorMessage: transaction.task?.errorMessage ?? null,
    taskCreatedAt: transaction.task?.createdAt.toISOString() ?? null,
    type: transaction.type,
    amount: transaction.amount,
    balanceAfter: transaction.balanceAfter,
    reason: transaction.reason,
    createdAt: transaction.createdAt.toISOString(),
  }));
}
