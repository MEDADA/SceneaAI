import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";

const plans: Array<{ name: string; price: string; description: string; features: string[] }> = [
  {
    name: "免费体验",
    price: "0",
    description: "每日少量积分，适合试用基础模型",
    features: ["基础文字模型", "基础图片模型", "历史记录有限"],
  },
  {
    name: "创作者版",
    price: "99",
    description: "适合自媒体、商家和小团队",
    features: ["每月固定积分", "高清导出", "保存项目", "收藏模板"],
  },
  {
    name: "专业版",
    price: "299",
    description: "适合设计师、投放和视频创作者",
    features: ["更多积分", "高质量模型", "批量生成", "商业授权说明"],
  },
];

export default function PricingPage() {
  return (
    <>
      <PageHeader
        title="会员积分"
        description="平台采用会员订阅、积分消耗和单独充值组合。每个模型明码标价，生成前展示预计积分。"
      />
      <section className="mx-auto grid max-w-7xl gap-4 px-5 py-8 md:grid-cols-3">
        {plans.map((plan) => (
          <article key={plan.name} className="rounded-lg border border-line bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-ink">{plan.name}</h2>
            <div className="mt-4 flex items-end gap-1">
              <span className="text-4xl font-semibold text-ink">¥{plan.price}</span>
              <span className="pb-1 text-sm text-slate-500">/月</span>
            </div>
            <p className="mt-4 min-h-12 text-sm leading-6 text-slate-600">{plan.description}</p>
            <div className="mt-5 flex flex-col gap-3">
              {plan.features.map((feature) => (
                <div key={feature} className="flex items-center gap-2 text-sm text-slate-700">
                  <CheckCircle2 className="size-4 text-signal" />
                  {feature}
                </div>
              ))}
            </div>
            <Link
              href="/workspace"
              className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-ink px-4 py-3 text-sm font-semibold text-white"
            >
              模拟购买
            </Link>
          </article>
        ))}
      </section>
    </>
  );
}
