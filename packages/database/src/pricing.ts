export type PricingPackageConfig = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  currency: string;
  credits: number;
  bonusCredits: number;
  billingPeriod: string;
  features: string[];
  status: string;
  isRecommended: boolean;
  sortOrder: number;
};

export type PricingPackageLike = Pick<
  PricingPackageConfig,
  "id" | "priceCents" | "credits" | "bonusCredits" | "status"
>;

export type ModelPricingInput = {
  costPerUseCents: number;
  minMarginPercent: number;
  pricePerUse: number;
  pricingFloorCentsPerCredit: number;
};

export type ModelPricingMetrics = {
  suggestedPricePerUse: number;
  grossMarginPercent: number;
  pricingStatus: "NEEDS_COST" | "BELOW_FLOOR" | "SAFE";
  revenueFloorCents: number;
};

export const DEFAULT_PRICING_FLOOR_CENTS_PER_CREDIT = 5;

export const defaultPricingPackages: PricingPackageConfig[] = [
  {
    id: "free-trial",
    name: "免费体验",
    description: "每月少量积分，适合试用基础模型和验证创作流程。",
    priceCents: 0,
    currency: "CNY",
    credits: 80,
    bonusCredits: 0,
    billingPeriod: "MONTHLY",
    features: ["基础文字生成", "基础图片生成", "历史记录保留 7 天"],
    status: "ACTIVE",
    isRecommended: false,
    sortOrder: 10,
  },
  {
    id: "starter-pack",
    name: "入门包",
    description: "低门槛补充积分，适合偶尔创作和首次付费体验。",
    priceCents: 1900,
    currency: "CNY",
    credits: 360,
    bonusCredits: 0,
    billingPeriod: "ONE_TIME",
    features: ["360 积分", "按需购买", "覆盖基础图文生成"],
    status: "ACTIVE",
    isRecommended: false,
    sortOrder: 20,
  },
  {
    id: "creator-pack",
    name: "创作者版",
    description: "适合自媒体、商家和小团队，覆盖日常图文视频创作。",
    priceCents: 9900,
    currency: "CNY",
    credits: 2000,
    bonusCredits: 200,
    billingPeriod: "MONTHLY",
    features: ["每月 2200 积分", "高清导出", "项目归档", "素材库管理"],
    status: "ACTIVE",
    isRecommended: true,
    sortOrder: 30,
  },
  {
    id: "pro-pack",
    name: "专业版",
    description: "适合设计师、投放团队和高频视频创作者。",
    priceCents: 29900,
    currency: "CNY",
    credits: 7200,
    bonusCredits: 800,
    billingPeriod: "MONTHLY",
    features: ["每月 8000 积分", "高质量模型", "批量生成", "商业授权说明"],
    status: "ACTIVE",
    isRecommended: false,
    sortOrder: 40,
  },
  {
    id: "team-pack",
    name: "团队版",
    description: "适合需要共享额度和人工服务的团队，正式开放前需人工审核。",
    priceCents: 69900,
    currency: "CNY",
    credits: 18000,
    bonusCredits: 2000,
    billingPeriod: "MONTHLY",
    features: ["每月 20000 积分", "团队积分池", "人工开通", "高成本模型额度审核"],
    status: "DRAFT",
    isRecommended: false,
    sortOrder: 50,
  },
];

export function calculateCentsPerCredit(pricingPackage: Pick<PricingPackageLike, "priceCents" | "credits" | "bonusCredits">) {
  const totalCredits = pricingPackage.credits + pricingPackage.bonusCredits;
  return pricingPackage.priceCents > 0 && totalCredits > 0 ? pricingPackage.priceCents / totalCredits : null;
}
export function calculatePricingFloor(
  pricingPackages: PricingPackageLike[],
  fallback = DEFAULT_PRICING_FLOOR_CENTS_PER_CREDIT,
) {
  const paidActivePackageRates = pricingPackages
    .filter((item) => item.status === "ACTIVE")
    .map(calculateCentsPerCredit)
    .filter((value): value is number => value !== null && value > 0);

  return paidActivePackageRates.length ? Math.min(...paidActivePackageRates) : fallback;
}

export function calculateModelPricing({
  costPerUseCents,
  minMarginPercent,
  pricePerUse,
  pricingFloorCentsPerCredit,
}: ModelPricingInput): ModelPricingMetrics {
  const safeMargin = Math.min(Math.max(minMarginPercent, 0), 90);
  const safeFloor = pricingFloorCentsPerCredit > 0
    ? pricingFloorCentsPerCredit
    : DEFAULT_PRICING_FLOOR_CENTS_PER_CREDIT;
  const revenueFloorCents = Math.max(pricePerUse * safeFloor, 0);
  const requiredRevenueCents = costPerUseCents > 0 ? costPerUseCents / (1 - safeMargin / 100) : 0;
  const suggestedPricePerUse = Math.max(0, Math.ceil(requiredRevenueCents / safeFloor));
  const grossMarginPercent =
    revenueFloorCents > 0 ? Math.round(((revenueFloorCents - costPerUseCents) / revenueFloorCents) * 100) : 100;
  const pricingStatus = costPerUseCents <= 0
    ? "NEEDS_COST"
    : pricePerUse < suggestedPricePerUse
      ? "BELOW_FLOOR"
      : "SAFE";

  return { suggestedPricePerUse, grossMarginPercent, pricingStatus, revenueFloorCents };
}
