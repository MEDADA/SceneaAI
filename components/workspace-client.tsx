"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Check,
  Copy,
  Download,
  FileText,
  Heart,
  ImageIcon,
  Loader2,
  Mic2,
  MoreHorizontal,
  PlayCircle,
  RefreshCw,
  Sparkles,
  Upload,
  Video,
  type LucideIcon,
} from "lucide-react";
import { getModelById, getTemplateById, mockModels, mockTemplates } from "@/lib/mock-data";
import type { CreatorType, TemplateField } from "@/lib/types";
import { typeLabels } from "@/lib/utils";

type GeneratedOutput = {
  type: "image" | "video" | "audio" | "text";
  text: string;
  title: string;
  taskId: string;
};

const typeMeta: Record<
  CreatorType,
  {
    action: string;
    inputTitle: string;
    helper: string;
    icon: LucideIcon;
    defaultPrompt: string;
    quantityLabel: string;
    quantityUnit: string;
    resultScenes: string[];
  }
> = {
  IMAGE: {
    action: "图片生成",
    inputTitle: "提示词与素材",
    helper: "可用于文生图、图生图、商品图、海报背景等场景。",
    icon: ImageIcon,
    defaultPrompt: "小红书探店封面，粉紫色傍晚街景，醒目的标题留白，干净高级，适合本地生活账号",
    quantityLabel: "生成数量",
    quantityUnit: "张",
    resultScenes: ["art-castle", "art-planet", "art-orbit", "art-portrait"],
  },
  VIDEO: {
    action: "视频生成",
    inputTitle: "视频脚本与素材",
    helper: "可生成图生视频、产品展示、短片分镜和口播结构。",
    icon: Video,
    defaultPrompt: "一款便携筋膜枪的 5 秒产品展示短片，开场突出质感，中段展示使用场景，结尾出现行动号召",
    quantityLabel: "生成条数",
    quantityUnit: "条",
    resultScenes: ["art-house", "art-planet"],
  },
  VOICE: {
    action: "语音生成",
    inputTitle: "配音文案",
    helper: "可生成广告配音、情绪旁白、探店口播和品牌解说。",
    icon: Mic2,
    defaultPrompt: "周末限时活动，双人套餐低至 99 元，今晚 8 点前预约还送招牌甜品，适合热情促销女声",
    quantityLabel: "生成版本",
    quantityUnit: "版",
    resultScenes: ["art-wave", "art-wave"],
  },
  TEXT: {
    action: "文字生成",
    inputTitle: "创作 Brief",
    helper: "可生成标题、脚本、广告文案、卖点提炼和 A/B 测试版本。",
    icon: FileText,
    defaultPrompt: "为夏天不脱妆粉底液生成 6 个小红书爆款标题，目标人群是油皮新手，语气真实、有种草感",
    quantityLabel: "生成版本",
    quantityUnit: "版",
    resultScenes: [],
  },
};

export function WorkspaceClient() {
  const searchParams = useSearchParams();
  const initialModelId = searchParams.get("model");
  const initialTemplateId = searchParams.get("template");
  const initialTemplate = getTemplateById(initialTemplateId);

  const [modelId, setModelId] = useState(initialModelId ?? initialTemplate?.recommendedModelId ?? "image-fast");
  const model = getModelById(modelId);
  const selectedTemplate = getTemplateById(initialTemplateId);
  const meta = typeMeta[model.type];

  const [prompt, setPrompt] = useState(selectedTemplate?.description ?? meta.defaultPrompt);
  const [quality, setQuality] = useState<"标准" | "高清">("标准");
  const [quantity, setQuantity] = useState(model.type === "IMAGE" ? 4 : model.type === "TEXT" ? 3 : 1);
  const [balance, setBalance] = useState(0);
  const [cost, setCost] = useState(0);
  const [creditMessage, setCreditMessage] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [output, setOutput] = useState<GeneratedOutput | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  const modelsByType = useMemo(() => mockModels.filter((item) => item.type === model.type), [model.type]);
  const templatesByType = useMemo(() => mockTemplates.filter((item) => item.type === model.type), [model.type]);
  const insufficientCredits = cost > balance;

  useEffect(() => {
    const nextModel = getModelById(modelId);
    setPrompt((current) => (current ? current : typeMeta[nextModel.type].defaultPrompt));
    setQuantity(nextModel.type === "IMAGE" ? 4 : nextModel.type === "TEXT" ? 3 : 1);
    setOutput(null);
  }, [modelId]);

  useEffect(() => {
    let ignore = false;

    async function loadCredits() {
      const response = await fetch("/api/credits");
      const data = await response.json();
      if (!ignore && data.user) {
        setBalance(data.user.credits);
      }
    }

    loadCredits().catch(() => setCreditMessage("积分余额读取失败，请稍后重试。"));

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;

    async function estimateCost() {
      const response = await fetch("/api/credits/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modelId, quantity, quality }),
      });
      const data = await response.json();
      if (!ignore && response.ok) {
        setCost(data.cost);
      }
    }

    estimateCost().catch(() => setCreditMessage("积分预估失败，请检查模型配置。"));

    return () => {
      ignore = true;
    };
  }, [modelId, quantity, quality]);

  async function handleGenerate(simulateFailure = false) {
    if (insufficientCredits) {
      setCreditMessage("积分不足，无法生成。请先前往会员积分页充值。");
      return;
    }

    setIsGenerating(true);
    setOutput(null);
    setErrorMessage("");
    setSaveMessage("");
    setCreditMessage("正在创建任务并扣除积分...");

    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        modelId,
        templateId: selectedTemplate?.id,
        prompt,
        quantity,
        quality,
        simulateFailure,
      }),
    });
    const data = await response.json();

    setIsGenerating(false);

    if (response.ok && data.ok) {
      setBalance(data.balance);
      setCreditMessage(`生成完成，已扣除 ${data.cost} 积分。`);
      setOutput({
        type: data.gatewayResult?.outputType ?? model.outputType,
        text: data.gatewayResult?.outputText ?? "生成完成，可继续保存、下载或换模型重做。",
        title: `${model.name} 生成结果`,
        taskId: data.task.id,
      });
      return;
    }

    if (response.status === 402) {
      setBalance(data.balance ?? balance);
      setCreditMessage("积分不足，已禁止生成。请先充值后再试。");
      return;
    }

    if (data.reason === "GENERATION_FAILED") {
      setBalance(data.balance ?? balance);
      const providerError = data.gatewayResult?.errorMessage || "生成失败，请稍后重试。";
      setErrorMessage(providerError);
      setCreditMessage(`生成失败，${data.cost} 积分已自动退回。`);
      return;
    }

    setErrorMessage(data.error || "生成失败，请稍后重试。");
    setCreditMessage("生成失败，请稍后重试。");
  }

  async function handleSaveProject() {
    if (!output?.taskId) {
      setSaveMessage("没有可保存的生成任务。");
      return;
    }

    setSaveMessage("正在保存为项目...");
    const response = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        taskId: output.taskId,
        title: output.title,
      }),
    });
    const data = await response.json();

    if (response.ok && data.ok) {
      setSaveMessage("已保存为项目，可在我的项目中查看。");
      return;
    }

    setSaveMessage(data.error || "保存项目失败，请稍后重试。");
  }

  return (
    <section className="mx-auto max-w-[1500px] px-5 pb-16 pt-6 lg:px-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-slate-500">
            创作工作台 <span className="mx-2 text-slate-300">/</span> {meta.action}
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-ink">按模型或模板开始创作</h1>
        </div>
        <div className="rounded-2xl border border-white/70 bg-white/70 px-5 py-3 text-sm font-semibold text-slate-600 shadow-soft">
          当前余额 <span className="ml-2 text-xl text-ink">{balance}</span> 积分
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[260px_1fr_330px]">
        <aside className="space-y-5">
          <Panel title="当前选择">
            <div className="flex items-center gap-3 rounded-2xl bg-violet-50 p-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-white text-brand">
                <meta.icon className="size-5" />
              </span>
              <div>
                <p className="font-semibold text-ink">{model.name}</p>
                <p className="text-xs text-slate-500">{typeLabels[model.type]}模型 · {model.pricePerUse} 积分/次</p>
              </div>
            </div>
            {selectedTemplate ? (
              <div className="mt-3 rounded-2xl bg-white/68 p-3 text-sm text-slate-600">
                <p className="font-semibold text-ink">{selectedTemplate.name}</p>
                <p className="mt-1 leading-5">{selectedTemplate.description}</p>
              </div>
            ) : null}
          </Panel>

          <Panel title="同类模型">
            <div className="space-y-2">
              {modelsByType.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setModelId(item.id)}
                  className={`w-full rounded-2xl px-3 py-3 text-left text-sm transition ${
                    item.id === model.id ? "bg-ink text-white shadow-soft" : "bg-white/64 text-slate-600 hover:bg-white"
                  }`}
                >
                  <span className="block font-semibold">{item.name}</span>
                  <span className={`mt-1 block text-xs ${item.id === model.id ? "text-white/72" : "text-slate-400"}`}>
                    {item.pricePerUse} 积分/次 · {item.quality}
                  </span>
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="推荐模板">
            <div className="space-y-2">
              {templatesByType.slice(0, 4).map((item) => (
                <a
                  key={item.id}
                  href={`/workspace?template=${item.id}&model=${item.recommendedModelId}`}
                  className="block rounded-2xl bg-white/64 px-3 py-3 text-sm text-slate-600 transition hover:bg-white"
                >
                  <span className="block font-semibold text-ink">{item.name}</span>
                  <span className="mt-1 block text-xs text-slate-400">{item.estimatedCredits} 预计积分 · {item.category}</span>
                </a>
              ))}
            </div>
          </Panel>
        </aside>

        <main className="glass-panel rounded-[30px] p-6 md:p-8">
          <div className="mb-6 flex items-start justify-between gap-5">
            <div>
              <h2 className="text-2xl font-semibold text-ink">{meta.inputTitle}</h2>
              <p className="mt-2 text-sm text-slate-500">{meta.helper}</p>
            </div>
            <button className="rounded-full p-2 text-slate-500 hover:bg-white" title="更多操作">
              <MoreHorizontal className="size-5" />
            </button>
          </div>

          {selectedTemplate ? <TemplateForm fields={selectedTemplate.formFields} /> : null}

          <label className="mt-5 block text-sm font-semibold text-slate-500">核心输入</label>
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            className="mt-3 min-h-[180px] w-full resize-none rounded-3xl border border-white/80 bg-white/72 p-5 text-base leading-7 text-slate-700 outline-none transition focus:border-violet-200 focus:bg-white"
          />

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <button className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/80 bg-white/70 px-4 py-3 text-sm font-semibold text-slate-600">
              <Upload className="size-4" />
              上传素材
            </button>
            <button className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/80 bg-white/70 px-4 py-3 text-sm font-semibold text-slate-600">
              <Sparkles className="size-4" />
              套用提示词
            </button>
            <button className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/80 bg-white/70 px-4 py-3 text-sm font-semibold text-slate-600">
              <RefreshCw className="size-4" />
              换模板重做
            </button>
          </div>

          <div className="mt-8">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-ink">生成结果</h3>
              {output ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-600">
                  <Check className="size-4" />
                  生成完成
                </span>
              ) : null}
            </div>

            {isGenerating ? (
              <div className="grid min-h-[300px] place-items-center rounded-3xl bg-white/56">
                <div className="text-center">
                  <Loader2 className="mx-auto size-10 animate-spin text-brand" />
                  <p className="mt-4 font-semibold text-ink">正在生成你的作品</p>
                  <p className="mt-1 text-sm text-slate-500">已先扣除 {cost} 积分，失败会自动退回</p>
                </div>
              </div>
            ) : errorMessage ? (
              <div className="rounded-3xl border border-rose-100 bg-rose-50/70 p-6">
                <h4 className="text-lg font-semibold text-rose-700">生成失败</h4>
                <p className="mt-3 text-sm leading-6 text-rose-600">{errorMessage}</p>
                <p className="mt-2 text-sm text-slate-500">本次扣除的积分已自动退回，可以调整内容或稍后再试。</p>
              </div>
            ) : output ? (
              <ResultPreview
                output={output}
                modelType={model.type}
                scenes={meta.resultScenes}
                quantity={quantity}
                onSaveProject={handleSaveProject}
                saveMessage={saveMessage}
              />
            ) : (
              <div className="grid min-h-[300px] place-items-center rounded-3xl border border-dashed border-violet-100 bg-white/42 text-center">
                <div>
                  <Sparkles className="mx-auto size-10 text-brand" />
                  <p className="mt-4 font-semibold text-ink">填写内容后生成结果</p>
                  <p className="mt-1 text-sm text-slate-500">结果可下载、收藏、复制文案或继续编辑。</p>
                </div>
              </div>
            )}
          </div>
        </main>

        <aside className="space-y-5">
          <Panel title="参数与价格">
            <Control label="模型">
              <select
                value={modelId}
                onChange={(event) => setModelId(event.target.value)}
                className="w-full rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-ink outline-none"
              >
                {mockModels.map((item) => (
                  <option key={item.id} value={item.id}>
                    {typeLabels[item.type]} · {item.name}
                  </option>
                ))}
              </select>
            </Control>

            <Control label={meta.quantityLabel}>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 4].map((item) => (
                  <button
                    key={item}
                    onClick={() => setQuantity(item)}
                    className={`rounded-2xl px-3 py-3 text-sm font-semibold ${
                      quantity === item ? "bg-violet-100 text-brand" : "bg-white text-slate-500"
                    }`}
                  >
                    {item}{meta.quantityUnit}
                  </button>
                ))}
              </div>
            </Control>

            <Control label="质量">
              <div className="grid grid-cols-2 rounded-2xl bg-white p-1 text-sm font-semibold">
                {(["标准", "高清"] as const).map((item) => (
                  <button
                    key={item}
                    onClick={() => setQuality(item)}
                    className={`rounded-xl px-3 py-2 ${quality === item ? "bg-violet-100 text-brand" : "text-slate-500"}`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </Control>

            <div className="mt-5 rounded-3xl bg-white/72 p-5">
              <div className="flex justify-between text-sm text-slate-500">
                <span>单次价格</span>
                <span className="font-semibold text-ink">{model.pricePerUse} 积分</span>
              </div>
              <div className="mt-3 flex justify-between text-sm text-slate-500">
                <span>预计消耗</span>
                <span className="font-semibold text-brand">{cost} 积分</span>
              </div>
              <div className="mt-3 flex justify-between text-sm text-slate-500">
                <span>当前余额</span>
                <span className="font-semibold text-ink">{balance} 积分</span>
              </div>
            </div>

            {insufficientCredits ? (
              <a href="/pricing" className="mt-4 block rounded-2xl bg-rose-50 px-4 py-3 text-center text-sm font-semibold text-rose-600">
                积分不足，前往充值
              </a>
            ) : null}
          </Panel>

          <button
            onClick={() => handleGenerate(false)}
            disabled={isGenerating || insufficientCredits}
            className="inline-flex min-h-16 w-full items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-violet-600 to-fuchsia-400 px-8 text-lg font-semibold text-white shadow-studio disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isGenerating ? <Loader2 className="size-5 animate-spin" /> : <Sparkles className="size-5" />}
            生成
          </button>
          <button
            onClick={() => handleGenerate(true)}
            disabled={isGenerating || insufficientCredits}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white/70 px-4 py-3 text-sm font-semibold text-slate-600 shadow-soft disabled:cursor-not-allowed disabled:opacity-60"
          >
            模拟失败退款
          </button>

          {creditMessage ? (
            <div className="rounded-3xl bg-white/68 p-4 text-sm leading-6 text-slate-600 shadow-soft">{creditMessage}</div>
          ) : null}
        </aside>
      </div>
    </section>
  );
}

function TemplateForm({ fields }: { fields: TemplateField[] }) {
  return (
    <div className="mb-5 grid gap-3 md:grid-cols-2">
      {fields.map((field) => (
        <label key={field.name} className={field.type === "textarea" ? "md:col-span-2" : ""}>
          <span className="text-sm font-semibold text-slate-500">{field.label}</span>
          {field.type === "select" ? (
            <select className="mt-2 w-full rounded-2xl border border-white/80 bg-white/72 px-4 py-3 text-sm text-slate-600 outline-none">
              {field.options?.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          ) : field.type === "textarea" ? (
            <textarea
              placeholder={field.placeholder}
              className="mt-2 min-h-20 w-full resize-none rounded-2xl border border-white/80 bg-white/72 px-4 py-3 text-sm text-slate-600 outline-none"
            />
          ) : (
            <input
              placeholder={field.placeholder}
              className="mt-2 w-full rounded-2xl border border-white/80 bg-white/72 px-4 py-3 text-sm text-slate-600 outline-none"
            />
          )}
        </label>
      ))}
    </div>
  );
}

function ResultPreview({
  output,
  modelType,
  scenes,
  quantity,
  onSaveProject,
  saveMessage,
}: {
  output: GeneratedOutput;
  modelType: CreatorType;
  scenes: string[];
  quantity: number;
  onSaveProject: () => void;
  saveMessage: string;
}) {
  if (modelType === "TEXT") {
    return (
      <div className="rounded-3xl bg-white/72 p-6 shadow-soft">
        <h4 className="text-lg font-semibold text-ink">{output.title}</h4>
        <pre className="mt-4 whitespace-pre-wrap rounded-2xl bg-slate-950 p-5 text-sm leading-7 text-white">{output.text}</pre>
        <ResultActions textOnly onSaveProject={onSaveProject} saveMessage={saveMessage} />
      </div>
    );
  }

  if (modelType === "VOICE") {
    return (
      <div className="rounded-3xl bg-white/72 p-6 shadow-soft">
        <h4 className="text-lg font-semibold text-ink">{output.title}</h4>
        <div className="art-wave mt-5 h-36 rounded-3xl" />
        <p className="mt-4 text-sm leading-6 text-slate-600">{output.text}</p>
        <ResultActions onSaveProject={onSaveProject} saveMessage={saveMessage} />
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: Math.min(quantity, 4) }).map((_, index) => (
        <div key={index} className="rounded-3xl bg-white/72 p-4 shadow-soft">
          <div className={`relative h-[260px] rounded-2xl ${scenes[index % scenes.length]}`}>
            {modelType === "VIDEO" ? (
              <span className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-slate-700">
                <PlayCircle className="size-7" />
              </span>
            ) : null}
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-600">{output.text}</p>
          <ResultActions onSaveProject={onSaveProject} saveMessage={saveMessage} />
        </div>
      ))}
    </div>
  );
}

function ResultActions({
  textOnly = false,
  onSaveProject,
  saveMessage,
}: {
  textOnly?: boolean;
  onSaveProject: () => void;
  saveMessage: string;
}) {
  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-3 text-sm font-semibold text-slate-500">
        <button className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2">
          {textOnly ? <Copy className="size-4" /> : <Download className="size-4" />}
          {textOnly ? "复制文案" : "下载"}
        </button>
        <button className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2">
          <Heart className="size-4" />
          收藏
        </button>
        <button
          onClick={onSaveProject}
          className="inline-flex items-center gap-2 rounded-full bg-violet-600 px-4 py-2 text-white"
        >
          <Sparkles className="size-4" />
          保存为项目
        </button>
        <button className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2">
          <RefreshCw className="size-4" />
          换模型重做
        </button>
      </div>
      {saveMessage ? <p className="mt-3 text-sm font-semibold text-slate-500">{saveMessage}</p> : null}
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="glass-panel rounded-3xl p-5">
      <h2 className="mb-4 text-base font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

function Control({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <p className="mb-2 text-sm font-semibold text-slate-500">{label}</p>
      {children}
    </div>
  );
}
