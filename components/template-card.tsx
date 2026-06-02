import Link from "next/link";
import { ArrowRight, Layers3, ListChecks } from "lucide-react";
import type { CreatorTemplate } from "@/lib/types";
import { getModelById } from "@/lib/mock-data";
import { typeLabels } from "@/lib/utils";

export function TemplateCard({ template }: { template: CreatorTemplate }) {
  const recommendedModel = getModelById(template.recommendedModelId);

  return (
    <article className="flex h-full flex-col rounded-lg border border-line bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-soft">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="rounded-md bg-violet-50 px-2 py-1 text-xs font-semibold text-violet-700">
            {typeLabels[template.type]} Prompt 模板
          </span>
          <h2 className="mt-4 text-xl font-semibold text-ink">{template.name}</h2>
          <p className="mt-1 text-sm text-slate-500">{template.category}</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold text-ink">{template.estimatedCredits}</div>
          <div className="text-xs text-slate-500">预计积分</div>
        </div>
      </div>

      <p className="mt-4 min-h-[72px] text-sm leading-6 text-slate-600">{template.goal}</p>

      <div className="mt-4 rounded-lg bg-mist p-3 text-sm">
        <div className="flex items-center gap-2 font-semibold text-ink">
          <Layers3 className="size-4" />
          默认模型
        </div>
        <div className="mt-1 text-slate-600">{recommendedModel.name}</div>
      </div>

      <div className="mt-3 rounded-lg bg-mist p-3 text-sm">
        <div className="flex items-center gap-2 font-semibold text-ink">
          <ListChecks className="size-4" />
          需要填写
        </div>
        <div className="mt-1 text-slate-600">{template.inputSchema.map((field) => field.label).join("、")}</div>
      </div>

      <div className="mt-3 rounded-lg bg-mist p-3 text-sm">
        <div className="font-semibold text-ink">可切换模型</div>
        <div className="mt-1 text-slate-600">{template.availableModelIds.length} 个同类型模型</div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {template.tags.map((tag) => (
          <span key={tag} className="rounded-md border border-line px-2 py-1 text-xs text-slate-500">
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-auto grid gap-2 pt-5 sm:grid-cols-2">
        <Link
          href={`/templates/${template.slug}`}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-line px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-mist"
        >
          查看详情
        </Link>
        <Link
          href={`/workspace?mode=${template.type}&template=${template.slug}&model=${template.recommendedModelId}`}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          使用模板
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </article>
  );
}
