"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Clipboard,
  Download,
  FilePlus2,
  Loader2,
  Play,
  Save,
  Sparkles,
  Upload,
} from "lucide-react";
import { generateMockResult } from "@/lib/mock-gateway";
import { getModelById, getTemplateById, mockModels, mockTemplates } from "@/lib/mock-data";
import type { GenerationResult } from "@/lib/types";
import { typeLabels } from "@/lib/utils";

const demoBalance = 260;

export function WorkspaceClient() {
  const searchParams = useSearchParams();
  const initialModelId = searchParams.get("model");
  const initialTemplateId = searchParams.get("template");
  const initialTemplate = getTemplateById(initialTemplateId);

  const [modelId, setModelId] = useState(initialModelId ?? initialTemplate?.recommendedModelId ?? "image-fast");
  const [templateId, setTemplateId] = useState(initialTemplateId ?? "");
  const [prompt, setPrompt] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [saved, setSaved] = useState(false);

  const model = getModelById(modelId);
  const template = getTemplateById(templateId);
  const estimatedCredits = model.pricePerUse * quantity;
  const canGenerate = estimatedCredits <= demoBalance && model.status === "ACTIVE";

  const compatibleTemplates = useMemo(
    () => mockTemplates.filter((item) => item.type === model.type || item.optionalModelIds.includes(model.id)),
    [model.id, model.type],
  );

  function handleGenerate() {
    if (!canGenerate) {
      return;
    }

    setIsGenerating(true);
    setSaved(false);
    window.setTimeout(() => {
      setResult(generateMockResult({ model, template, prompt, quantity }));
      setIsGenerating(false);
    }, 900);
  }

  function handleTemplateChange(nextTemplateId: string) {
    setTemplateId(nextTemplateId);
    const nextTemplate = getTemplateById(nextTemplateId);
    if (nextTemplate) {
      setModelId(nextTemplate.recommendedModelId);
    }
  }

  return (
    <section className="mx-auto grid max-w-7xl gap-4 px-5 py-8 xl:grid-cols-[260px_minmax(0,1fr)_300px]">
      <aside className="flex flex-col gap-4">
        <Panel title="当前选择">
          <div className="flex flex-col gap-3">
            <InfoRow label="创作类型" value={typeLabels[model.type]} />
            <InfoRow label="模型" value={model.name} />
            <InfoRow label="模板" value={template?.name ?? "自由创作"} />
          </div>
        </Panel>
        <Panel title="最近任务">
          <div className="flex flex-col gap-3 text-sm text-slate-600">
            <TaskLine title="商品主图提案" meta="图片 · 30 积分" />
            <TaskLine title="小红书标题 10 组" meta="文字 · 3 积分" />
            <TaskLine title="门店广告配音" meta="语音 · 8 积分" />
          </div>
        </Panel>
      </aside>

      <div className="flex flex-col gap-4">
        <Panel title="输入内容">
          <div className="grid gap-4 lg:grid-cols-2">
            <label className="flex flex-col gap-2 text-sm font-semibold text-ink">
              模型
              <select
                value={modelId}
                onChange={(event) => setModelId(event.target.value)}
                className="rounded-lg border border-line bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-brand"
              >
                {mockModels.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} · {item.pricePerUse} 积分
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-2 text-sm font-semibold text-ink">
              模板
              <select
                value={templateId}
                onChange={(event) => handleTemplateChange(event.target.value)}
                className="rounded-lg border border-line bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-brand"
              >
                <option value="">自由创作</option>
                {compatibleTemplates.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {template ? (
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {template.formFields.map((field) => (
                <label key={field.name} className="flex flex-col gap-2 text-sm font-semibold text-ink">
                  {field.label}
                  {field.type === "textarea" ? (
                    <textarea
                      placeholder={field.placeholder}
                      className="min-h-24 rounded-lg border border-line bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-brand"
                    />
                  ) : field.type === "select" ? (
                    <select className="rounded-lg border border-line bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-brand">
                      {field.options?.map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      placeholder={field.placeholder}
                      className="rounded-lg border border-line bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-brand"
                    />
                  )}
                </label>
              ))}
            </div>
          ) : null}

          <label className="mt-5 flex flex-col gap-2 text-sm font-semibold text-ink">
            补充提示词
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="描述你想生成的内容、目标人群、风格、尺寸或平台要求。"
              className="min-h-32 rounded-lg border border-line bg-white px-4 py-3 text-sm font-medium leading-6 text-slate-700 outline-none transition focus:border-brand"
            />
          </label>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <button className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
              <Upload className="size-4" />
              上传素材
            </button>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={!canGenerate || isGenerating}
              className="inline-flex min-w-40 items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-[#3548f0] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {isGenerating ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {isGenerating ? "生成中" : "开始生成"}
            </button>
          </div>
        </Panel>

        <Panel title="生成结果">
          {!result && !isGenerating ? (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-lg border border-dashed border-line bg-mist text-center">
              <FilePlus2 className="size-10 text-slate-400" />
              <h2 className="mt-4 text-lg font-semibold text-ink">还没有生成结果</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                选择模型或模板，填写内容后即可生成 mock 结果。真实 AI API 会在后续阶段接入。
              </p>
            </div>
          ) : null}

          {isGenerating ? (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-lg bg-mist text-center">
              <Loader2 className="size-10 animate-spin text-brand" />
              <h2 className="mt-4 text-lg font-semibold text-ink">正在模拟生成</h2>
              <p className="mt-2 text-sm text-slate-500">系统正在创建任务、扣除积分并返回结果。</p>
            </div>
          ) : null}

          {result ? (
            <div className="rounded-lg border border-line bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-brand">任务 {result.id}</p>
                  <h2 className="mt-2 text-2xl font-semibold text-ink">{result.title}</h2>
                </div>
                <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-600">
                  已消耗 {result.creditsCost} 积分
                </span>
              </div>
              <pre className="mt-5 whitespace-pre-wrap rounded-lg bg-ink p-5 text-sm leading-7 text-white">
                {result.body}
              </pre>
              <div className="mt-5 flex flex-wrap gap-2">
                <button className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  <Clipboard className="size-4" />
                  复制文案
                </button>
                <button className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  <Download className="size-4" />
                  下载
                </button>
                <button
                  onClick={() => setSaved(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  <Save className="size-4" />
                  {saved ? "已保存" : "保存到项目"}
                </button>
              </div>
            </div>
          ) : null}
        </Panel>
      </div>

      <aside className="flex flex-col gap-4">
        <Panel title="积分预估">
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-2 text-sm font-semibold text-ink">
              生成数量
              <input
                type="number"
                min={1}
                max={8}
                value={quantity}
                onChange={(event) => setQuantity(Number(event.target.value))}
                className="rounded-lg border border-line bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-brand"
              />
            </label>
            <InfoRow label="模型单价" value={`${model.pricePerUse} 积分/次`} />
            <InfoRow label="预计消耗" value={`${estimatedCredits} 积分`} emphasis />
            <InfoRow label="当前余额" value={`${demoBalance} 积分`} />
            {!canGenerate ? (
              <div className="rounded-lg bg-amber-50 p-3 text-sm font-medium leading-6 text-amber-800">
                余额不足或模型暂不可用，请减少生成数量或前往会员积分页充值。
              </div>
            ) : null}
          </div>
        </Panel>
        <Panel title="输出动作">
          <div className="grid gap-2">
            {["继续编辑", "换模型重做", "生成配音", "生成视频"].map((action) => (
              <button
                key={action}
                className="inline-flex items-center justify-between rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {action}
                <Play className="size-3" />
              </button>
            ))}
          </div>
        </Panel>
      </aside>
    </section>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-normal text-slate-500">{title}</h2>
      {children}
    </section>
  );
}

function InfoRow({
  label,
  value,
  emphasis,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className={emphasis ? "text-lg font-semibold text-brand" : "font-semibold text-ink"}>{value}</span>
    </div>
  );
}

function TaskLine({ title, meta }: { title: string; meta: string }) {
  return (
    <div className="rounded-lg border border-line p-3">
      <div className="font-semibold text-ink">{title}</div>
      <div className="mt-1 text-xs text-slate-500">{meta}</div>
    </div>
  );
}
