import Link from "next/link";
import { ArrowRight, CheckCircle2, Gauge, Star, Zap } from "lucide-react";
import type { CreatorModel } from "@/lib/types";
import { typeLabels } from "@/lib/utils";

export function ModelCard({ model }: { model: CreatorModel }) {
  const disabled = model.status !== "ACTIVE";

  return (
    <article className="flex h-full flex-col rounded-lg border border-line bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-soft">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
              {typeLabels[model.type]}模型
            </span>
            <span className="rounded-md bg-violet-50 px-2 py-1 text-xs font-semibold text-violet-700">{model.vendor}</span>
            {model.isHot ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
                <Star className="size-3" />
                热门
              </span>
            ) : null}
            {disabled ? <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-400">待接入</span> : null}
          </div>
          <h2 className="mt-4 text-xl font-semibold text-ink">{model.name}</h2>
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold text-ink">{model.pricePerUse}</div>
          <div className="text-xs text-slate-500">积分/次</div>
        </div>
      </div>

      <p className="mt-4 min-h-[72px] text-sm leading-6 text-slate-600">{model.description}</p>

      <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
        <div className="rounded-lg bg-mist p-3">
          <div className="flex items-center gap-2 font-semibold text-ink">
            <Gauge className="size-4" />
            速度
          </div>
          <div className="mt-1 text-slate-500">{model.speed}</div>
        </div>
        <div className="rounded-lg bg-mist p-3">
          <div className="flex items-center gap-2 font-semibold text-ink">
            <CheckCircle2 className="size-4" />
            质量
          </div>
          <div className="mt-1 text-slate-500">{model.quality}</div>
        </div>
        <div className="rounded-lg bg-mist p-3">
          <div className="flex items-center gap-2 font-semibold text-ink">
            <Zap className="size-4" />
            厂商
          </div>
          <div className="mt-1 truncate text-slate-500">{model.vendor}</div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {model.tags.map((tag) => (
          <span key={tag} className="rounded-md border border-line px-2 py-1 text-xs text-slate-500">
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-auto pt-5">
        <Link
          href={disabled ? "#" : `/workspace?mode=${model.type}&model=${model.id}`}
          aria-disabled={disabled}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition ${
            disabled ? "cursor-not-allowed bg-slate-100 text-slate-400" : "bg-ink text-white hover:bg-slate-800"
          }`}
        >
          {disabled ? "暂未接入" : "用此模型创作"}
          {!disabled ? <ArrowRight className="size-4" /> : null}
        </Link>
      </div>
    </article>
  );
}
