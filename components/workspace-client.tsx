"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Check,
  Download,
  Heart,
  ImageIcon,
  Loader2,
  MoreHorizontal,
  Plus,
  Settings2,
  Sparkles,
} from "lucide-react";
import { getModelById, getTemplateById, mockModels } from "@/lib/mock-data";
import { typeLabels } from "@/lib/utils";

export function WorkspaceClient() {
  const searchParams = useSearchParams();
  const initialModelId = searchParams.get("model");
  const initialTemplateId = searchParams.get("template");
  const initialTemplate = getTemplateById(initialTemplateId);

  const [modelId, setModelId] = useState(initialModelId ?? initialTemplate?.recommendedModelId ?? "image-fast");
  const [prompt, setPrompt] = useState("梦幻星空下的城堡，粉紫色的天空，浪漫的氛围，高清细节，电影级光影");
  const [quality, setQuality] = useState<"标准" | "高清">("高清");
  const [balance, setBalance] = useState(0);
  const [cost, setCost] = useState(0);
  const [creditMessage, setCreditMessage] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasResult, setHasResult] = useState(true);

  const model = getModelById(modelId);
  const quantity = 4;
  const insufficientCredits = cost > balance;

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
  }, [modelId, quality]);

  async function handleGenerate(simulateFailure = false) {
    if (insufficientCredits) {
      setCreditMessage("积分不足，无法生成。请先前往会员积分页充值。");
      return;
    }

    setIsGenerating(true);
    setHasResult(false);
    setCreditMessage("正在创建任务并扣除积分...");

    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        modelId,
        prompt,
        quantity,
        quality,
        simulateFailure,
      }),
    });
    const data = await response.json();

    setIsGenerating(false);
    setHasResult(true);

    if (response.ok && data.ok) {
      setBalance(data.balance);
      setCreditMessage(`生成完成，已扣除 ${data.cost} 积分。`);
      return;
    }

    if (response.status === 402) {
      setBalance(data.balance ?? balance);
      setCreditMessage("积分不足，已禁止生成。请先充值后再试。");
      return;
    }

    if (data.reason === "GENERATION_FAILED") {
      setBalance(data.balance ?? balance);
      setCreditMessage(`生成失败，${data.cost} 积分已自动退回。`);
      return;
    }

    setCreditMessage("生成失败，请稍后重试。");
  }

  return (
    <section className="mx-auto max-w-[1440px] px-5 pb-28 pt-6 lg:px-10">
      <div className="mb-8 text-center text-sm font-semibold text-slate-500">
        {typeLabels[model.type]}生成 <span className="mx-2 text-slate-300">/</span> 文生图
      </div>

      <div className="glass-panel rounded-[30px] p-7 md:p-9">
        <div className="mb-8 flex items-start justify-between gap-5">
          <div className="flex items-start gap-4">
            <span className="size-11 rounded-full bg-gradient-to-br from-slate-800 via-indigo-900 to-rose-200" />
            <div>
              <div className="flex items-center gap-3">
                <h2 className="font-semibold text-ink">Aurorina</h2>
                <span className="text-sm text-slate-400">10:30 AM</span>
              </div>
              <textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                className="mt-3 min-h-16 w-full min-w-[260px] resize-none bg-transparent text-base leading-7 text-slate-700 outline-none md:min-w-[720px]"
              />
            </div>
          </div>
          <button className="rounded-full p-2 text-slate-500 hover:bg-white">
            <MoreHorizontal className="size-5" />
          </button>
        </div>

        <div className="mb-6 flex items-center gap-4">
          <span className="relative grid size-11 place-items-center rounded-full bg-gradient-to-br from-white via-violet-100 to-indigo-200 shadow-soft">
            <span className="absolute inset-2 rounded-full bg-gradient-to-br from-violet-400 via-indigo-400 to-fuchsia-300 opacity-90" />
            <Sparkles className="relative size-4 text-white" />
          </span>
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-400">
            <strong className="text-base text-ink">AI Generation Hub</strong>
            <span>10:31 AM</span>
            <span>·</span>
            <span>{model.name}</span>
            <span>·</span>
            <span>1024x1536</span>
            <span>·</span>
            <span>预计消耗 {cost} 次</span>
            {hasResult ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-600">
                <Check className="size-4" />
                生成完成
              </span>
            ) : null}
          </div>
        </div>

        {isGenerating ? (
          <div className="grid min-h-[360px] place-items-center rounded-3xl bg-white/56">
            <div className="text-center">
              <Loader2 className="mx-auto size-10 animate-spin text-brand" />
              <p className="mt-4 font-semibold text-ink">正在生成你的作品</p>
              <p className="mt-1 text-sm text-slate-500">已先扣除 {cost} 次，失败会自动退回</p>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {["art-castle", "art-planet", "art-orbit", "art-castle"].map((scene, index) => (
              <GeneratedCard key={`${scene}-${index}`} scene={scene} />
            ))}
          </div>
        )}
      </div>

      <div className="fixed bottom-7 left-1/2 z-30 w-[calc(100%-2rem)] max-w-[1320px] -translate-x-1/2 lg:ml-[66px]">
        <div className="glass-panel grid gap-5 rounded-[30px] p-5 xl:grid-cols-[230px_150px_160px_180px_170px_90px_180px] xl:items-center">
          <Control label="模型选择">
            <select
              value={modelId}
              onChange={(event) => setModelId(event.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-ink outline-none"
            >
              {mockModels.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Control>
          <Control label="画面比例">
            <button className="inline-flex w-full items-center gap-3 rounded-2xl bg-violet-50 px-4 py-3 text-sm font-semibold text-ink">
              <ImageIcon className="size-5 text-brand" />
              9:16
            </button>
          </Control>
          <Control label="生成数量">
            <button className="w-full rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-ink">{quantity}张</button>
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
          <Control label="风格参考">
            <button className="inline-flex w-full items-center justify-between rounded-2xl bg-white px-3 py-2">
              <span className="size-9 rounded-xl art-planet" />
              <Plus className="size-5 text-slate-500" />
            </button>
          </Control>
          <Control label="高级设置">
            <button
              onClick={() => handleGenerate(true)}
              className="grid size-12 place-items-center rounded-2xl bg-white text-slate-600"
              title="模拟失败并自动退款"
            >
              <Settings2 className="size-5" />
            </button>
          </Control>
          <button
            onClick={() => handleGenerate(false)}
            disabled={isGenerating || insufficientCredits}
            className="inline-flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-400 px-8 text-lg font-semibold text-white shadow-studio disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isGenerating ? <Loader2 className="size-5 animate-spin" /> : <Sparkles className="size-5" />}
            生成
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-center text-sm text-slate-400">
          <span>提示词小技巧：描述越详细，生成效果越好哦～</span>
          <span>当前余额 {balance}</span>
          <span>预计消耗 {cost}</span>
          {insufficientCredits ? (
            <a href="/pricing" className="font-semibold text-brand">
              积分不足，去充值
            </a>
          ) : null}
          {creditMessage ? <span className="font-semibold text-slate-600">{creditMessage}</span> : null}
        </div>
      </div>
    </section>
  );
}

function GeneratedCard({ scene }: { scene: string }) {
  return (
    <div>
      <div className={`h-[380px] rounded-xl ${scene}`} />
      <div className="mt-4 flex items-center gap-7 px-4 text-slate-500">
        <Download className="size-5" />
        <Heart className="size-5" />
        <MoreHorizontal className="size-5" />
      </div>
    </div>
  );
}

function Control({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-3 text-sm font-semibold text-slate-500">{label}</p>
      {children}
    </div>
  );
}
