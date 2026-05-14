import Link from "next/link";
import { ArrowRight, BadgeCheck, Layers3 } from "lucide-react";
import type { CreatorTemplate } from "@/lib/types";
import { getModelById } from "@/lib/mock-data";
import { typeLabels } from "@/lib/utils";

export function TemplateCard({ template }: { template: CreatorTemplate }) {
  const recommendedModel = getModelById(template.recommendedModelId);

  return (
    <article className="flex h-full flex-col rounded-lg border border-line bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-soft">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
            {typeLabels[template.type]}模板
          </span>
          <h2 className="mt-4 text-xl font-semibold text-ink">{template.name}</h2>
          <p className="mt-1 text-sm text-slate-500">{template.category} · {template.industry}</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold text-ink">{template.estimatedCredits}</div>
          <div className="text-xs text-slate-500">预计积分</div>
        </div>
      </div>

      <p className="mt-4 min-h-[72px] text-sm leading-6 text-slate-600">{template.description}</p>

      <div className="mt-4 rounded-lg bg-mist p-3 text-sm">
        <div className="flex items-center gap-2 font-semibold text-ink">
          <Layers3 className="size-4" />
          推荐模型
        </div>
        <div className="mt-1 text-slate-600">{recommendedModel.name}</div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {template.tags.map((tag) => (
          <span key={tag} className="rounded-md border border-line px-2 py-1 text-xs text-slate-500">
            {tag}
          </span>
        ))}
        {template.supportsBatch ? (
          <span className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-xs text-slate-500">
            <BadgeCheck className="size-3" />
            支持批量
          </span>
        ) : null}
      </div>

      <div className="mt-auto pt-5">
        <Link
          href={`/workspace?template=${template.id}&model=${template.recommendedModelId}`}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          套用模板
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </article>
  );
}
