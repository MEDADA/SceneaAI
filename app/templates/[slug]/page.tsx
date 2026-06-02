import Link from "next/link";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Layers3 } from "lucide-react";
import { getModelById } from "@/lib/mock-data";
import { getTemplateBySlug, listTemplates } from "@/lib/templates";
import { typeLabels } from "@/lib/utils";

export async function generateStaticParams() {
  const templates = await listTemplates();
  return templates.map((template) => ({ slug: template.slug }));
}

export default async function TemplateDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const template = await getTemplateBySlug(slug);

  if (!template) {
    notFound();
  }

  const recommendedModel = getModelById(template.recommendedModelId);
  const availableModels = template.availableModelIds.map(getModelById);
  const example = template.examples[0];

  return (
    <section className="mx-auto max-w-6xl px-5 py-10">
      <div className="glass-panel rounded-[32px] p-8 md:p-10">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-sm font-semibold text-brand">{typeLabels[template.type]} Prompt 模板</p>
            <h1 className="mt-3 text-3xl font-semibold text-ink">{template.name}</h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600">{template.description}</p>
          </div>
          <Link
            href={`/workspace?mode=${template.type}&template=${template.slug}&model=${template.recommendedModelId}`}
            className="inline-flex items-center gap-2 rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white"
          >
            使用模板
            <ArrowRight className="size-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <InfoCard title="模板目标" body={template.goal} />
          <InfoCard title="推荐模型" body={recommendedModel.name} />
          <InfoCard title="预计积分" body={`${template.estimatedCredits} 积分起`} />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <Block title="适合场景">
              <div className="flex flex-wrap gap-2">
                {template.suitableScenes.map((scene) => (
                  <span key={scene} className="rounded-full bg-white/70 px-3 py-2 text-sm font-semibold text-slate-600">
                    {scene}
                  </span>
                ))}
              </div>
            </Block>

            <Block title="动态表单字段">
              <div className="grid gap-3 md:grid-cols-2">
                {template.inputSchema.map((field) => (
                  <div key={field.name} className="rounded-2xl bg-white/70 p-4">
                    <p className="font-semibold text-ink">
                      {field.label}
                      {field.required ? <span className="ml-1 text-rose-500">*</span> : null}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">{field.placeholder || field.helpText || field.type}</p>
                  </div>
                ))}
              </div>
            </Block>

            {example ? (
              <Block title="示例输入与输出">
                <div className="rounded-2xl bg-white/70 p-5">
                  <h3 className="font-semibold text-ink">{example.title}</h3>
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <pre className="whitespace-pre-wrap rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                      {JSON.stringify(example.input, null, 2)}
                    </pre>
                    <p className="rounded-2xl bg-slate-950 p-4 text-sm leading-6 text-white">{example.output}</p>
                  </div>
                </div>
              </Block>
            ) : null}
          </div>

          <aside className="space-y-5">
            <Block title="可用模型">
              <div className="space-y-3">
                {availableModels.map((model) => (
                  <div key={model.id} className="rounded-2xl bg-white/70 p-4">
                    <div className="flex items-center gap-2 font-semibold text-ink">
                      <Layers3 className="size-4" />
                      {model.name}
                    </div>
                    <p className="mt-2 text-sm text-slate-500">
                      {model.vendor} · {model.pricePerUse} 积分/次 · {model.speed} · {model.quality}
                    </p>
                  </div>
                ))}
              </div>
            </Block>

            <Block title="输出格式">
              <p className="text-sm leading-6 text-slate-600">{template.outputSchema}</p>
            </Block>

            <Block title="模板职责">
              <p className="text-sm leading-6 text-slate-600">
                该模板负责动态表单、系统提示词、负面提示词、参数默认值和输出格式；真实生成能力由上方模型提供。
              </p>
            </Block>
          </aside>
        </div>
      </div>
    </section>
  );
}

function InfoCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl bg-white/72 p-5 shadow-soft">
      <p className="text-sm font-semibold text-slate-500">{title}</p>
      <p className="mt-2 font-semibold text-ink">{body}</p>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-white/40 p-5">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-ink">
        <CheckCircle2 className="size-5 text-brand" />
        {title}
      </h2>
      {children}
    </section>
  );
}
