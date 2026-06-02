import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const FALLBACK_FLOOR_CENTS_PER_CREDIT = 5;

function calculateCentsPerCredit(pricingPackage) {
  const totalCredits = pricingPackage.credits + pricingPackage.bonusCredits;
  return pricingPackage.priceCents > 0 && totalCredits > 0 ? pricingPackage.priceCents / totalCredits : null;
}
function calculateSuggestedPrice(model, pricingFloorCentsPerCredit) {
  const margin = Math.min(Math.max(model.minMarginPercent, 0), 90);
  const requiredRevenueCents = model.costPerUseCents / (1 - margin / 100);
  return Math.max(0, Math.ceil(requiredRevenueCents / pricingFloorCentsPerCredit));
}

try {
  const [packages, models] = await Promise.all([
    prisma.pricingPackage.findMany({
      where: { status: "ACTIVE" },
      orderBy: [{ sortOrder: "asc" }, { priceCents: "asc" }],
    }),
    prisma.model.findMany({
      where: { status: "ACTIVE" },
      orderBy: [{ type: "asc" }, { id: "asc" }],
    }),
  ]);

  const paidPackages = packages
    .map((item) => ({ ...item, centsPerCredit: calculateCentsPerCredit(item) }))
    .filter((item) => item.centsPerCredit !== null);
  const pricingFloorCentsPerCredit = paidPackages.length
    ? Math.min(...paidPackages.map((item) => item.centsPerCredit))
    : FALLBACK_FLOOR_CENTS_PER_CREDIT;
  const errors = [];

  for (const pricingPackage of paidPackages) {
    if (pricingPackage.credits + pricingPackage.bonusCredits <= 0) {
      errors.push(`套餐 ${pricingPackage.id} 没有可用积分。`);
    }
  }

  for (const model of models) {
    if (model.costPerUseCents <= 0) {
      errors.push(`已上线模型 ${model.id} 尚未填写真实成本。`);
      continue;
    }

    const suggestedPrice = calculateSuggestedPrice(model, pricingFloorCentsPerCredit);
    if (model.pricePerUse < suggestedPrice) {
      errors.push(`已上线模型 ${model.id} 当前 ${model.pricePerUse} 积分，低于安全线 ${suggestedPrice} 积分。`);
    }
  }

  if (errors.length) {
    console.error("Pricing integrity check failed:");
    for (const error of errors) console.error(`- ${error}`);
    process.exitCode = 1;
  } else {
    const floorPackages = paidPackages
      .filter((item) => item.centsPerCredit === pricingFloorCentsPerCredit)
      .map((item) => item.name)
      .join("、");
    console.log(
      `Pricing integrity check passed: ${packages.length} active packages, ${models.length} active models, floor ${pricingFloorCentsPerCredit.toFixed(2)} cents/credit from ${floorPackages || "fallback"}.`,
    );
  }
} finally {
  await prisma.$disconnect();
}
