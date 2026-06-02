import { CheckCircle2 } from "lucide-react";
import { calculateCentsPerCredit } from "@ai-generation-hub/database/pricing";
import { PageHeader } from "@/components/page-header";
import { PricingPurchaseButton } from "@/components/pricing-purchase-button";
import { listPricingPackages } from "@/lib/pricing";

function formatPrice(priceCents: number) {
  if (priceCents <= 0) {
    return "0";
  }

  return String(Math.round(priceCents / 100));
}

function billingLabel(period: string) {
  if (period === "MONTHLY") return "/月";
  if (period === "YEARLY") return "/年";
  return "/次";
}

export default async function PricingPage() {
  const plans = await listPricingPackages();

  return (
    <>
      <PageHeader
        title="会员积分"
        description="平台采用会员订阅、积分消耗和单独充值组合。每个模型明码标价，生成前展示预计积分。"
      />
      <section className="mx-auto grid max-w-7xl gap-4 px-5 py-8 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan) => (
          <article
            key={plan.id}
            className={`rounded-lg border bg-white p-6 shadow-sm ${plan.isRecommended ? "border-violet-300 ring-2 ring-violet-100" : "border-line"}`}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-xl font-semibold text-ink">{plan.name}</h2>
              {plan.isRecommended ? (
                <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-brand">推荐</span>
              ) : null}
            </div>
            <div className="mt-4 flex items-end gap-1">
              <span className="text-4xl font-semibold text-ink">¥{formatPrice(plan.priceCents)}</span>
              <span className="pb-1 text-sm text-slate-500">{billingLabel(plan.billingPeriod)}</span>
            </div>
            <p className="mt-3 text-sm font-semibold text-brand">
              {plan.credits + plan.bonusCredits} 积分
              {plan.bonusCredits > 0 ? `（含赠送 ${plan.bonusCredits}）` : ""}
            </p>
            {calculateCentsPerCredit(plan) ? (
              <p className="mt-1 text-xs text-slate-500">
                约 ¥{((calculateCentsPerCredit(plan) || 0) / 100).toFixed(3)} / 积分
              </p>
            ) : null}
            <p className="mt-4 min-h-12 text-sm leading-6 text-slate-600">{plan.description}</p>
            <div className="mt-5 flex flex-col gap-3">
              {plan.features.map((feature) => (
                <div key={feature} className="flex items-center gap-2 text-sm text-slate-700">
                  <CheckCircle2 className="size-4 text-signal" />
                  {feature}
                </div>
              ))}
            </div>
            <PricingPurchaseButton packageId={plan.id} disabled={plan.priceCents <= 0} />
          </article>
        ))}
      </section>
    </>
  );
}
