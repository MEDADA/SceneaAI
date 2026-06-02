"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileText,
  FolderOpen,
  Heart,
  ImageIcon,
  Loader2,
  Maximize2,
  Mic2,
  MoreHorizontal,
  PlayCircle,
  Plus,
  Settings2,
  Sparkles,
  Upload,
  Video,
  Wand2,
  X,
  type LucideIcon,
} from "lucide-react";
import { ImagePreview } from "@/components/image-preview";
import { ChatTranscriptSkeleton } from "@/components/page-skeleton";
import {
  allowedReferenceAssetTypes,
  isCapabilityEnabled as isModelCapabilityEnabled,
  normalizeModelCapabilities,
} from "@/lib/model-capabilities";
import { getModelById, getTemplateById, mockModels, mockTemplates } from "@/lib/mock-data";
import { compileTemplatePrompt, createInitialTemplateValues, type TemplateInputValues } from "@/lib/prompt-templates";
import type { CreatorModel, CreatorTemplate, CreatorType, TemplateField } from "@/lib/types";

type GeneratedOutput = {
  type: "image" | "video" | "audio" | "text";
  text: string;
  title: string;
  taskId: string;
  url?: string;
  urls?: string[];
  quantity?: number;
  projectId?: string;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  mode: CreatorType;
  text: string;
  time: string;
  title?: string;
  modelName?: string;
  status?: "idle" | "generating" | "done" | "error";
  output?: GeneratedOutput;
  assets?: AssetOption[];
};

type TaskHistoryItem = {
  id: string;
  projectId?: string | null;
  type: CreatorType;
  status: string;
  prompt: string;
  outputText: string;
  outputUrl: string;
  outputUrls?: string[];
  quantity?: number;
  outputType: "image" | "video" | "audio" | "text";
  errorMessage?: string | null;
  modelName: string;
  createdAt: string;
};

type TaskPollItem = {
  id: string;
  status: string;
  outputText: string;
  outputUrl: string;
  outputUrls?: string[];
  quantity?: number;
  outputType: "image" | "video" | "audio" | "text";
  errorMessage?: string | null;
  modelName: string;
};

type AssetOption = {
  id: string;
  type: "IMAGE" | "VIDEO" | "AUDIO" | "TEXT" | "OTHER";
  source: "GENERATED" | "UPLOADED" | string;
  url: string;
  name: string;
  createdAt: string;
  folderName: string | null;
  modelName: string | null;
};

type AssetFolderOption = {
  id: string;
  name: string;
};

type ModeMeta = {
  label: string;
  crumb: string;
  prompt: string;
  placeholder: string;
  icon: LucideIcon;
  defaultModelId: string;
  resultScenes: string[];
  ratioOptions: string[];
  parameterLabel: string;
  unit: string;
};

type WorkspaceCapabilities = NonNullable<CreatorModel["capabilities"]>;
type CapabilityControl = keyof NonNullable<WorkspaceCapabilities["enabledControls"]>;

const modeMeta: Record<CreatorType, ModeMeta> = {
  IMAGE: {
    label: "图片生成",
    crumb: "图片生成 / 文生图",
    prompt: "梦幻星空下的城堡，粉紫色天空，浪漫氛围，高清细节，电影级光影",
    placeholder: "描述画面主体、风格、镜头、光线和比例，例如：粉紫星空、远景城堡、电影级光影。",
    icon: ImageIcon,
    defaultModelId: "image-fast",
    resultScenes: ["art-castle", "art-planet", "art-orbit", "art-portrait"],
    ratioOptions: ["9:16", "1:1", "4:3", "3:4"],
    parameterLabel: "比例",
    unit: "张",
  },
  VIDEO: {
    label: "视频生成",
    crumb: "视频生成 / 图生视频",
    prompt: "产品从暗场中缓慢旋转，光线扫过金属边缘，镜头推进，结尾出现品牌标语",
    placeholder: "描述镜头运动、时长、节奏、主体动作和结尾画面。",
    icon: Video,
    defaultModelId: "video-product",
    resultScenes: ["art-house", "art-planet"],
    ratioOptions: ["16:9", "9:16", "1:1"],
    parameterLabel: "比例",
    unit: "条",
  },
  VOICE: {
    label: "声音生成",
    crumb: "声音生成 / 文本配音",
    prompt: "用温暖、清晰、带一点期待感的声音朗读一段新品发布会开场白",
    placeholder: "输入需要配音的文案，并补充声音性格、语速、情绪和场景。",
    icon: Mic2,
    defaultModelId: "volcengine-tts-meilinvyou",
    resultScenes: ["art-wave"],
    ratioOptions: ["0.9x", "1.0x", "1.1x"],
    parameterLabel: "语速",
    unit: "段",
  },
  TEXT: {
    label: "文本生成",
    crumb: "文本生成 / 营销文案",
    prompt: "为一款轻量 AI 创作工具写 6 条小红书标题，面向独立设计师和内容运营",
    placeholder: "输入主题、受众、卖点、发布渠道和想要的语气。",
    icon: FileText,
    defaultModelId: "volcengine-doubao-seed-1-6-flash",
    resultScenes: [],
    ratioOptions: ["短文", "长文", "大纲"],
    parameterLabel: "篇幅",
    unit: "篇",
  },
};

const modeOrder: CreatorType[] = ["IMAGE", "VIDEO", "VOICE", "TEXT"];
const defaultWorkspaceMode: CreatorType = "IMAGE";
const workspaceFieldBaseClassName =
  "mt-1 w-full rounded-xl border border-slate-100 bg-white/90 px-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-violet-200 focus:bg-white focus:ring-2 focus:ring-violet-100";
const workspaceInputClassName = `${workspaceFieldBaseClassName} h-9`;
const workspaceTextareaClassName = `${workspaceFieldBaseClassName} min-h-12 resize-none py-2 leading-6`;

const cleanModelNames: Record<string, { name: string; detail: string }> = {
  "image-fast": { name: "Seedream 4.0", detail: "火山方舟图片生成，适合通用文生图" },
  "image-pro": { name: "Seedream 4.5", detail: "更高质量图片生成测试" },
  "image-seedream-5-lite": { name: "Seedream 5.0 Lite", detail: "新一代轻量图片生成，质量更稳" },
  "image-seedream-3": { name: "Seedream 3.0", detail: "历史文生图模型，待开通" },
  "image-seededit-3": { name: "SeedEdit 3.0", detail: "图片编辑模型，待完善编辑流程" },
  "video-product": { name: "Seedance 1.0 Pro", detail: "火山方舟视频生成，已验证可用" },
  "volcengine-tts-meilinvyou": { name: "美丽女友音色", detail: "火山 TTS 中文女声音色，适合口播和旁白" },
  "volcengine-tts-yangguangqingnian": { name: "阳光青年音色", detail: "火山 TTS 中文男声音色，适合口播和旁白" },
  "volcengine-doubao-seed-1-6-flash": { name: "Doubao Flash", detail: "快速文案，低消耗" },
  "volcengine-doubao-seed-1-6": { name: "Doubao Pro", detail: "长文推理，结构更强" },
};

function getAssetUploadError(file: File, mode: "IMAGE" | "VIDEO") {
  if (mode === "IMAGE" && !file.type.startsWith("image/")) {
    return "图片生成只支持上传图片素材。";
  }

  const maxSize = file.type.startsWith("video/") ? 200 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > maxSize) {
    return file.type.startsWith("video/") ? "视频素材不能超过 200MB。" : "图片素材不能超过 10MB。";
  }

  return null;
}

function isCreatorType(value: string | null): value is CreatorType {
  return Boolean(value && modeOrder.includes(value as CreatorType));
}

function getDefaultModelForMode(mode: CreatorType, models: CreatorModel[] = mockModels) {
  return (
    models.find((item) => item.id === modeMeta[mode].defaultModelId && item.status === "ACTIVE") ||
    models.find((item) => item.type === mode && item.status === "ACTIVE") ||
    getModelById(modeMeta[mode].defaultModelId)
  );
}

function getModelFromList(models: CreatorModel[], modelId: string) {
  return models.find((item) => item.id === modelId) || getModelById(modelId);
}

function replaceWorkspaceUrl(mode: CreatorType, modelId: string, templateId?: string | null) {
  const params = new URLSearchParams({ mode, model: modelId });

  if (templateId) {
    params.set("template", templateId);
  }

  window.history.replaceState(null, "", `/workspace?${params.toString()}`);
}

function buildModeParams(mode: CreatorType, ratio: string) {
  if (!ratio) {
    return {};
  }

  if (mode === "IMAGE" || mode === "VIDEO") {
    return { ratio };
  }

  if (mode === "VOICE") {
    return { speedRatio: parseSpeedRatio(ratio) };
  }

  return { length: ratio };
}

function parseSpeedRatio(value: string) {
  const ratio = Number(value.replace("x", ""));
  return Number.isFinite(ratio) ? ratio : 1;
}

function buildTemplateDisplayPrompt(template: CreatorTemplate, values: TemplateInputValues, extraPrompt: string) {
  const filledFields = template.inputSchema
    .map((field) => {
      const value = values[field.name]?.trim();
      return value ? `${field.label}：${value}` : "";
    })
    .filter(Boolean);
  const extra = extraPrompt.trim() ? [`补充要求：${extraPrompt.trim()}`] : [];

  return [`使用模板：${template.name}`, ...filledFields, ...extra].join("\n");
}

function resolveTemplateControlValue(template: CreatorTemplate, meta: ModeMeta) {
  const params = template.defaultParams;

  if (template.type === "VOICE") {
    const speed = Number(params.speedRatio || 1);
    const value = `${Number.isFinite(speed) ? speed.toFixed(1) : "1.0"}x`;
    return meta.ratioOptions.includes(value) ? value : meta.ratioOptions[0];
  }

  if (typeof params.ratio === "string" && meta.ratioOptions.includes(params.ratio)) {
    return params.ratio;
  }

  if (typeof params.aspectRatio === "string" && meta.ratioOptions.includes(params.aspectRatio)) {
    return params.aspectRatio;
  }

  if (typeof params.length === "string" && meta.ratioOptions.includes(params.length)) {
    return params.length;
  }

  return meta.ratioOptions[0];
}

function getModelCapabilities(model: CreatorModel): WorkspaceCapabilities {
  return normalizeModelCapabilities(model);
}

function isCapabilityEnabled(capabilities: WorkspaceCapabilities, control: CapabilityControl) {
  return isModelCapabilityEnabled(capabilities, control);
}

function getPrimaryParameterOptions(mode: CreatorType, capabilities: WorkspaceCapabilities, meta: ModeMeta) {
  if (mode === "IMAGE" || mode === "VIDEO") {
    if (!isCapabilityEnabled(capabilities, "aspectRatio")) return [];
    return capabilities.aspectRatios?.length ? capabilities.aspectRatios : meta.ratioOptions;
  }

  if (mode === "VOICE") {
    if (!isCapabilityEnabled(capabilities, "speedRatio")) return [];
    return capabilities.speedRatios?.length ? capabilities.speedRatios : meta.ratioOptions;
  }

  if (!isCapabilityEnabled(capabilities, "length")) return [];
  return capabilities.lengthOptions?.length ? capabilities.lengthOptions : meta.ratioOptions;
}

function resolveTemplateControlValueForModel(template: CreatorTemplate, model: CreatorModel) {
  const templateMeta = modeMeta[template.type];
  const options = getPrimaryParameterOptions(template.type, getModelCapabilities(model), templateMeta);
  const params = template.defaultParams;

  if (template.type === "VOICE") {
    const speed = Number(params.speedRatio || 1);
    const value = `${Number.isFinite(speed) ? speed.toFixed(1) : "1.0"}x`;
    return options.includes(value) ? value : options[0];
  }

  const candidates = [params.ratio, params.aspectRatio, params.length];
  const matched = candidates.find((value): value is string => typeof value === "string" && options.includes(value));
  return matched || options[0] || "";
}

function filterAssetsByCapabilities(assets: AssetOption[], capabilities: WorkspaceCapabilities) {
  const acceptedTypes = allowedReferenceAssetTypes(capabilities);
  const maxAssets = capabilities.maxReferenceAssets ?? (acceptedTypes.length ? 4 : 0);

  if (!acceptedTypes.length || maxAssets <= 0) {
    return [];
  }

  return assets.filter((asset) => acceptedTypes.includes(asset.type as "IMAGE" | "VIDEO")).slice(-maxAssets);
}

function canUseReferenceAssets(capabilities: WorkspaceCapabilities) {
  const acceptedTypes = allowedReferenceAssetTypes(capabilities);
  const maxAssets = capabilities.maxReferenceAssets ?? (acceptedTypes.length ? 4 : 0);

  if (maxAssets <= 0) {
    return false;
  }

  return acceptedTypes.length > 0;
}

export function WorkspaceClient({ models = mockModels }: { models?: CreatorModel[] }) {
  const allModels = models.length ? models : mockModels;
  const searchParams = useSearchParams();
  const initialTemplateId = searchParams.get("template");
  const initialModelId = searchParams.get("model");
  const initialModeParam = searchParams.get("mode");
  const initialTemplate = getTemplateById(initialTemplateId);
  const explicitModel = allModels.find((item) => item.id === initialModelId && item.status === "ACTIVE");
  const initialMode = explicitModel?.type || initialTemplate?.type || (isCreatorType(initialModeParam) ? initialModeParam : defaultWorkspaceMode);
  const initialModel =
    explicitModel ||
    allModels.find((item) => item.id === initialTemplate?.recommendedModelId && item.status === "ACTIVE") ||
    getDefaultModelForMode(initialMode, allModels);
  const [mode, setMode] = useState<CreatorType>(initialMode);
  const [modelId, setModelId] = useState(initialModel.id);
  const [activeTemplateId, setActiveTemplateId] = useState(initialTemplate?.id || "");
  const model = getModelFromList(allModels, modelId);
  const meta = modeMeta[mode];
  const activeTemplate = getTemplateById(activeTemplateId);
  const capabilities = useMemo(() => getModelCapabilities(model), [model]);
  const parameterOptions = useMemo(() => getPrimaryParameterOptions(mode, capabilities, meta), [capabilities, meta, mode]);

  const [templateValues, setTemplateValues] = useState<TemplateInputValues>(() =>
    createInitialTemplateValues(initialTemplate),
  );
  const [prompt, setPrompt] = useState(initialTemplate ? "" : modeMeta[initialModel.type].prompt);
  const [ratio, setRatio] = useState(
    getPrimaryParameterOptions(initialModel.type, getModelCapabilities(initialModel), modeMeta[initialModel.type])[0] || "",
  );
  const [quantity, setQuantity] = useState(Number(initialTemplate?.defaultParams.quantity || (initialModel.type === "IMAGE" ? 4 : 1)));
  const [balance, setBalance] = useState<number | null>(null);
  const [cost, setCost] = useState(0);
  const [, setCreditMessage] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [output, setOutput] = useState<GeneratedOutput | null>(null);
  const [conversation, setConversation] = useState<ChatMessage[]>(() => [createIntroMessage(initialModel.type)]);
  const [errorMessage, setErrorMessage] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [selectedAssets, setSelectedAssets] = useState<AssetOption[]>([]);
  const [showAssetPanel, setShowAssetPanel] = useState(false);
  const [showTemplatePanel, setShowTemplatePanel] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const transcriptScrollRequestRef = useRef<"instant" | "smooth" | null>("instant");
  const lastConversationLengthRef = useRef(0);

  const switchableModels = useMemo(() => {
    const byType = allModels.filter((item) => item.type === mode && item.status === "ACTIVE");
    if (!activeTemplate) {
      return byType;
    }

    const orderedIds = [
      activeTemplate.recommendedModelId,
      ...activeTemplate.availableModelIds.filter((id) => id !== activeTemplate.recommendedModelId),
    ];
    const recommended = orderedIds
      .map((id) => allModels.find((item) => item.id === id && item.status === "ACTIVE"))
      .filter(Boolean) as CreatorModel[];
    const rest = byType.filter((item) => !orderedIds.includes(item.id));
    return [...recommended, ...rest];
  }, [allModels, mode, activeTemplate]);

  const modelInfo = cleanModelNames[model.id] || {
    name: model.name,
    detail: `${model.pricePerUse} credits / use`,
  };
  const insufficientCredits = balance !== null && cost > balance;
  const canUseAssets = (mode === "IMAGE" || mode === "VIDEO") && canUseReferenceAssets(capabilities);
  const maxQuantity = isCapabilityEnabled(capabilities, "quantity") ? capabilities.maxQuantity ?? (mode === "IMAGE" || mode === "TEXT" ? 4 : 1) : 1;
  const templateOptions = useMemo(
    () =>
      mockTemplates
        .filter((template) => template.status === "ACTIVE" && template.type === mode)
        .sort((a, b) => a.estimatedCredits - b.estimatedCredits),
    [mode],
  );

  useEffect(() => {
    const next = getModelFromList(allModels, modelId);
    if (next.type === mode) {
      return;
    }
    const fallback = allModels.find((item) => item.type === mode && item.status === "ACTIVE") || getModelById(modeMeta[mode].defaultModelId);
    setModelId(fallback.id);
    setPrompt(modeMeta[mode].prompt);
    setRatio(getPrimaryParameterOptions(mode, getModelCapabilities(fallback), modeMeta[mode])[0] || "");
    setQuantity(mode === "IMAGE" ? 4 : 1);
    setOutput(null);
    setSelectedAssets([]);
    setShowAssetPanel(false);
  }, [allModels, mode, modelId]);

  useEffect(() => {
    if (parameterOptions.length && !parameterOptions.includes(ratio)) {
      setRatio(parameterOptions[0]);
    }

    setSelectedAssets((items) => filterAssetsByCapabilities(items, capabilities));
  }, [capabilities, parameterOptions, ratio]);

  useEffect(() => {
    if (quantity > maxQuantity) {
      setQuantity(maxQuantity);
      return;
    }

    if (quantity < 1 || !isCapabilityEnabled(capabilities, "quantity")) {
      setQuantity(1);
    }
  }, [capabilities, maxQuantity, quantity]);

  useEffect(() => {
    if (!canUseAssets) {
      setShowAssetPanel(false);
    }
  }, [canUseAssets]);

  useEffect(() => {
    if (activeTemplate && activeTemplate.type !== mode) {
      setActiveTemplateId("");
      setTemplateValues({});
    }
  }, [activeTemplate, mode]);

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
        body: JSON.stringify({ modelId, quantity }),
      });
      const data = await response.json();
      if (!ignore && response.ok) {
        setCost(data.cost);
      }
    }

    estimateCost().catch(() => setCreditMessage("消耗估算失败，请检查模型配置。"));

    return () => {
      ignore = true;
    };
  }, [modelId, quantity]);

  useEffect(() => {
    let ignore = false;
    setHistoryLoading(true);
    transcriptScrollRequestRef.current = "instant";

    async function loadHistory() {
      const response = await fetch(`/api/tasks?type=${mode}&limit=6`);
      const data = await response.json();

      if (ignore) {
        return;
      }

      if (!response.ok) {
        transcriptScrollRequestRef.current = "instant";
        setConversation([createIntroMessage(mode)]);
        setHistoryLoading(false);
        return;
      }

      const history = ((data.tasks || []) as TaskHistoryItem[]).flatMap(taskToMessages);
      transcriptScrollRequestRef.current = "instant";
      setConversation(history.length ? history : [createIntroMessage(mode)]);
      setHistoryLoading(false);
    }

    loadHistory().catch(() => {
      transcriptScrollRequestRef.current = "instant";
      setConversation([createIntroMessage(mode)]);
      setHistoryLoading(false);
    });

    return () => {
      ignore = true;
    };
  }, [mode]);

  useLayoutEffect(() => {
    const node = transcriptRef.current;
    if (!node || historyLoading) {
      return;
    }

    const requestedBehavior = transcriptScrollRequestRef.current;
    const conversationLengthChanged = conversation.length !== lastConversationLengthRef.current;

    if (requestedBehavior === "instant") {
      node.scrollTop = node.scrollHeight;
    } else if (requestedBehavior === "smooth" || (isGenerating && conversationLengthChanged)) {
      node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
    }

    transcriptScrollRequestRef.current = null;
    lastConversationLengthRef.current = conversation.length;
  }, [conversation, historyLoading, isGenerating]);

  function handleApplyTemplate(template: CreatorTemplate) {
    setActiveTemplateId(template.id);
    setMode(template.type);
    setModelId(template.recommendedModelId);
    setTemplateValues(createInitialTemplateValues(template));
    setPrompt("");
    const templateModel = getModelFromList(allModels, template.recommendedModelId);

    setRatio(resolveTemplateControlValueForModel(template, templateModel));
    setQuantity(Number(template.defaultParams.quantity || (template.type === "IMAGE" ? 4 : 1)));
    setOutput(null);
    setSelectedAssets([]);
    setShowAssetPanel(false);
    setShowTemplatePanel(false);
    replaceWorkspaceUrl(template.type, template.recommendedModelId, template.slug);
  }

  function handleModeChange(nextMode: CreatorType) {
    const nextModel = getDefaultModelForMode(nextMode, allModels);

    setMode(nextMode);
    setModelId(nextModel.id);
    setActiveTemplateId("");
    setTemplateValues({});
    setPrompt(modeMeta[nextMode].prompt);
    setRatio(getPrimaryParameterOptions(nextMode, getModelCapabilities(nextModel), modeMeta[nextMode])[0] || "");
    setQuantity(nextMode === "IMAGE" ? 4 : 1);
    setOutput(null);
    setSelectedAssets([]);
    setShowAssetPanel(false);
    setShowTemplatePanel(false);
    replaceWorkspaceUrl(nextMode, nextModel.id);
  }

  function handleModelChange(nextModelId: string) {
    const nextModel = getModelFromList(allModels, nextModelId);

    setModelId(nextModel.id);
    setRatio(getPrimaryParameterOptions(nextModel.type, getModelCapabilities(nextModel), modeMeta[nextModel.type])[0] || "");
    replaceWorkspaceUrl(nextModel.type, nextModel.id, activeTemplate?.slug);
  }

  async function handleGenerate(simulateFailure = false) {
    if (insufficientCredits) {
      setCreditMessage("积分不足，请先充值或降低生成数量。");
      return;
    }

    const payload = buildGeneratePayload();
    if (!payload.ok) {
      setErrorMessage(payload.error);
      return;
    }

    const userMessage: ChatMessage = {
      id: createMessageId("user"),
      role: "user",
      mode,
      text: payload.displayPrompt || prompt,
      time: formatTime(),
      assets: selectedAssets,
    };
    const pendingMessageId = createMessageId("assistant");
    const pendingMessage: ChatMessage = {
      id: pendingMessageId,
      role: "assistant",
      mode,
      title: `${modelInfo.name} 正在生成`,
      text: `正在调用 ${modelInfo.name}，生成完成后会直接写入这条对话。`,
      time: formatTime(),
      modelName: modelInfo.name,
      status: "generating",
    };

    transcriptScrollRequestRef.current = "smooth";
    setConversation((items) => [...items, userMessage, pendingMessage]);
    setIsGenerating(true);
    setOutput(null);
    setErrorMessage("");
    setSaveMessage("");
    setCreditMessage("正在生成，请稍候...");

    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        modelId,
        ...payload.body,
        quantity,
        simulateFailure,
        async: mode === "VIDEO",
      }),
    });
    const data = await response.json();

    setIsGenerating(false);

    if (response.ok && data.ok) {
      if (data.async && data.task?.id) {
        setBalance(data.balance);
        setCreditMessage(`视频任务已提交，已消耗 ${data.cost} 次，正在后台生成...`);
        pollGenerationTask(data.task.id, pendingMessageId, data.cost);
        return;
      }

      setBalance(data.balance);
      setCreditMessage(`生成完成，消耗 ${data.cost} 次。`);
      const nextOutput: GeneratedOutput = {
        type: data.gatewayResult?.outputType ?? model.outputType,
        text: data.gatewayResult?.outputText ?? "生成完成，结果已保存到当前任务。",
        title: `${modelInfo.name} 生成结果`,
        taskId: data.task.id,
        url: data.gatewayResult?.outputUrl,
        urls: data.gatewayResult?.outputUrls,
        quantity,
      };
      setOutput(nextOutput);
      transcriptScrollRequestRef.current = "smooth";
      setConversation((items) =>
        items.map((item) =>
          item.id === pendingMessageId
            ? {
                ...item,
                title: nextOutput.title,
                text: nextOutput.text,
                status: "done",
                output: nextOutput,
              }
            : item,
        ),
      );
      return;
    }

    if (response.status === 402) {
      transcriptScrollRequestRef.current = "smooth";
      setConversation((items) =>
        items.map((item) =>
          item.id === pendingMessageId
            ? { ...item, title: "生成未开始", text: "当前积分不足，请充值或降低生成数量后再试。", status: "error" }
            : item,
        ),
      );
      setBalance(data.balance ?? balance ?? 0);
      setCreditMessage("积分不足，无法开始生成。");
      return;
    }

    if (data.reason === "GENERATION_FAILED") {
      transcriptScrollRequestRef.current = "smooth";
      setConversation((items) =>
        items.map((item) =>
          item.id === pendingMessageId
            ? {
                ...item,
                title: "生成失败",
                text: data.gatewayResult?.errorMessage || "生成失败，积分已自动退回。",
                status: "error",
              }
            : item,
        ),
      );
      setBalance(data.balance ?? balance ?? 0);
      setErrorMessage(data.gatewayResult?.errorMessage || "生成失败，积分已自动退回。");
      setCreditMessage(`生成失败，${data.cost} 次已退回。`);
      return;
    }

    setErrorMessage(data.error || "生成失败，请稍后重试。");
    setCreditMessage("生成失败。");
    markGenericFailure(pendingMessageId, data);
  }

  function markGenericFailure(pendingMessageId: string, data: { error?: string }) {
    transcriptScrollRequestRef.current = "smooth";
    setConversation((items) =>
      items.map((item) =>
        item.id === pendingMessageId
          ? { ...item, title: "生成失败", text: data.error || "生成失败，请稍后重试。", status: "error" }
          : item,
      ),
    );
  }

  async function pollGenerationTask(taskId: string, pendingMessageId: string, spentCost: number) {
    const maxAttempts = 80;
    const intervalMs = 3000;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs));

      const response = await fetch(`/api/tasks/${taskId}`);
      const data = await response.json().catch(() => ({}));
      const task = data.task as TaskPollItem | undefined;

      if (!response.ok || !task) {
        continue;
      }

      if (task.status === "PROCESSING" || task.status === "PENDING") {
        transcriptScrollRequestRef.current = "smooth";
        setConversation((items) =>
          items.map((item) =>
            item.id === pendingMessageId
              ? {
                  ...item,
                  title: `${modelInfo.name} 正在生成`,
                  text: `视频任务正在处理中，已轮询 ${attempt + 1} 次。结果完成后会写入这条对话。`,
                  status: "generating",
                }
              : item,
          ),
        );
        continue;
      }

      if (task.status === "COMPLETED") {
        const nextOutput: GeneratedOutput = {
          type: task.outputType,
          text: task.outputText || "视频生成完成，结果已保存到当前任务。",
          title: `${task.modelName || modelInfo.name} 生成结果`,
          taskId: task.id,
          url: task.outputUrl,
          urls: task.outputUrls,
          quantity: task.quantity,
        };
        setOutput(nextOutput);
        setCreditMessage(`视频生成完成，消耗 ${spentCost} 次。`);
        transcriptScrollRequestRef.current = "smooth";
        setConversation((items) =>
          items.map((item) =>
            item.id === pendingMessageId
              ? {
                  ...item,
                  title: nextOutput.title,
                  text: nextOutput.text,
                  status: "done",
                  output: nextOutput,
                }
              : item,
          ),
        );
        return;
      }

      if (task.status === "FAILED") {
        setErrorMessage(task.errorMessage || "视频生成失败，积分已按失败逻辑处理。");
        setCreditMessage("视频生成失败，请查看任务错误信息。");
        transcriptScrollRequestRef.current = "smooth";
        setConversation((items) =>
          items.map((item) =>
            item.id === pendingMessageId
              ? {
                  ...item,
                  title: "视频生成失败",
                  text: task.errorMessage || "视频生成失败，请稍后重试。",
                  status: "error",
                }
              : item,
          ),
        );
        return;
      }
    }

    transcriptScrollRequestRef.current = "smooth";
    setConversation((items) =>
      items.map((item) =>
        item.id === pendingMessageId
          ? {
              ...item,
              title: "视频仍在生成",
              text: "视频任务耗时较长，稍后可在历史记录或项目归档中查看结果。",
              status: "generating",
            }
          : item,
      ),
    );
  }

  function buildGeneratePayload() {
    if (!activeTemplate) {
      if (!prompt.trim()) {
        return { ok: false as const, error: "请先输入创作提示词。" };
      }

      return {
        ok: true as const,
        displayPrompt: prompt,
        body: {
          prompt,
          assetIds: selectedAssets.map((asset) => asset.id),
          defaultParams: buildModeParams(mode, ratio),
        },
      };
    }

    const compiled = compileTemplatePrompt(activeTemplate, templateValues);
    if (!compiled.ok) {
      return { ok: false as const, error: compiled.error };
    }

    const finalPrompt = [compiled.prompt, prompt.trim() ? `补充要求：${prompt.trim()}` : ""].filter(Boolean).join("\n\n");

    return {
      ok: true as const,
      displayPrompt: buildTemplateDisplayPrompt(activeTemplate, compiled.values, prompt),
      body: {
        templateId: activeTemplate.id,
        prompt: finalPrompt,
        templateInput: compiled.values,
        assetIds: selectedAssets.map((asset) => asset.id),
        systemPrompt: compiled.systemPrompt,
        negativePrompt: compiled.negativePrompt,
        outputSchema: compiled.outputSchema,
        defaultParams: {
          ...compiled.defaultParams,
          ...buildModeParams(mode, ratio),
        },
      },
    };
  }

  async function handleSaveProject() {
    if (!output?.taskId) {
      setSaveMessage("当前没有可保存的生成任务。");
      return;
    }

    setSaveMessage("正在保存到项目...");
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
      setSaveMessage("已保存到项目。");
      return;
    }

    setSaveMessage(data.error || "保存失败，请稍后重试。");
  }

  async function handleSaveProjectWithProjectLink(targetOutput: GeneratedOutput | null = output) {
    if (!targetOutput?.taskId) {
      setSaveMessage("当前没有可保存的生成任务。");
      return;
    }

    setSaveMessage("正在保存到项目...");
    const response = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        taskId: targetOutput.taskId,
        title: targetOutput.title,
      }),
    });
    const data = await response.json();

    if (response.ok && data.ok) {
      const projectId = data.project?.id;
      setOutput((current) => (current?.taskId === targetOutput.taskId ? { ...current, projectId } : current));
      transcriptScrollRequestRef.current = "smooth";
      setConversation((items) =>
        items.map((item) =>
          item.output?.taskId === targetOutput.taskId
            ? {
                ...item,
                output: { ...item.output, projectId },
              }
            : item,
        ),
      );
      setSaveMessage("已保存到项目。");
      return;
    }

    setSaveMessage(data.error || "保存失败，请稍后重试。");
  }

  async function handleCopyResult(targetOutput: GeneratedOutput | null = output) {
    if (!targetOutput?.text) {
      setSaveMessage("当前没有可复制的文本结果。");
      return;
    }

    await navigator.clipboard.writeText(targetOutput.text);
    setSaveMessage("已复制到剪贴板。");
  }

  function handleDownloadResult(targetOutput: GeneratedOutput | null = output) {
    if (!targetOutput) {
      setSaveMessage("当前没有可下载的生成结果。");
      return;
    }

    if (targetOutput.url?.startsWith("/uploads/")) {
      const link = document.createElement("a");
      link.href = targetOutput.url;
      link.download = safeFilename(targetOutput.title);
      link.click();
      setSaveMessage("已开始下载生成结果。");
      return;
    }

    const blob = new Blob([targetOutput.text || targetOutput.title], { type: "text/plain;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `${safeFilename(targetOutput.title)}.txt`;
    link.click();
    URL.revokeObjectURL(objectUrl);
    setSaveMessage("已导出结果文本。");
  }

  return (
    <section className="workspace-stage h-dvh overflow-hidden px-4 py-3 md:px-8">
      <div className="relative mx-auto flex h-full max-w-[1500px] flex-col">
        <main className="min-h-0 flex-1">
          <section className="workspace-conversation flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-[30px] border border-white/80 bg-white/80 shadow-[0_28px_90px_rgba(89,94,134,0.13)] backdrop-blur-2xl">
              <ChatHeader meta={meta} modelInfo={modelInfo} />
              <ChatTranscript
                refNode={transcriptRef}
                messages={conversation}
                isLoading={historyLoading}
                mode={mode}
                quantity={quantity}
                scenes={meta.resultScenes}
                onSaveProject={handleSaveProjectWithProjectLink}
                onCopyResult={handleCopyResult}
                onDownloadResult={handleDownloadResult}
                saveMessage={saveMessage}
              />

              <ChatComposer
                mode={mode}
                prompt={prompt}
                placeholder={meta.placeholder}
                selectedTemplate={activeTemplate}
                templates={templateOptions}
                showTemplatePanel={showTemplatePanel}
                fields={activeTemplate?.inputSchema}
                values={templateValues}
                selectedAssets={selectedAssets}
                onAssetsChange={setSelectedAssets}
                isGenerating={isGenerating}
                insufficientCredits={insufficientCredits}
                cost={cost}
                models={switchableModels}
                modelId={modelId}
                ratio={ratio}
                ratioOptions={parameterOptions}
                parameterLabel={meta.parameterLabel}
                quantity={quantity}
                maxQuantity={maxQuantity}
                capabilities={capabilities}
                unit={meta.unit}
                canUseAssets={canUseAssets}
                showAssetPanel={showAssetPanel}
                onModeChange={handleModeChange}
                onTemplateApply={handleApplyTemplate}
                onTemplateClear={() => {
                  setActiveTemplateId("");
                  setTemplateValues({});
                  setPrompt(modeMeta[mode].prompt);
                  setShowTemplatePanel(false);
                  replaceWorkspaceUrl(mode, modelId);
                }}
                onToggleTemplatePanel={() => setShowTemplatePanel((open) => !open)}
                onModelChange={handleModelChange}
                onRatioChange={setRatio}
                onQuantityChange={setQuantity}
                onTemplateChange={setTemplateValues}
                onPromptChange={setPrompt}
                onAssetRemove={(assetId) => setSelectedAssets((items) => items.filter((asset) => asset.id !== assetId))}
                onToggleAssetPanel={() => setShowAssetPanel((open) => !open)}
                onGenerate={() => handleGenerate(false)}
              />
            </section>
        </main>
      </div>
    </section>
  );
}

function ModeRail({ mode, onModeChange }: { mode: CreatorType; onModeChange: (mode: CreatorType) => void }) {
  return (
    <aside className="hidden w-[86px] shrink-0 flex-col items-center rounded-[34px] border border-white/70 bg-white/52 py-6 shadow-soft backdrop-blur-2xl xl:flex">
      <div className="relative mb-12 grid size-12 place-items-center rounded-full bg-gradient-to-br from-white via-violet-100 to-indigo-200 shadow-soft">
        <span className="absolute inset-2 rounded-full bg-gradient-to-br from-violet-400 via-indigo-400 to-fuchsia-300" />
        <Sparkles className="relative size-5 text-white" />
      </div>
      <nav className="flex flex-1 flex-col items-center gap-4">
        {modeOrder.map((item) => {
          const Icon = modeMeta[item].icon;
          const active = item === mode;
          return (
            <button
              key={item}
              type="button"
              title={modeMeta[item].label}
              onClick={() => onModeChange(item)}
              className={`grid size-14 place-items-center rounded-2xl transition ${
                active ? "bg-violet-100 text-violet-600 shadow-soft" : "text-slate-600 hover:bg-white/80 hover:text-violet-600"
              }`}
            >
              <Icon className="size-6" />
            </button>
          );
        })}
      </nav>
      <div className="grid size-11 place-items-center rounded-full bg-gradient-to-br from-slate-900 via-indigo-900 to-rose-200 shadow-soft" />
    </aside>
  );
}

function WorkbenchTopBar({ balance, crumb }: { balance: number; crumb: string }) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-2">
      <div className="hidden items-center gap-3 text-lg font-semibold text-ink md:flex">
        <span className="relative grid size-10 place-items-center rounded-full bg-gradient-to-br from-white via-violet-100 to-indigo-200 shadow-soft">
          <span className="absolute inset-2 rounded-full bg-gradient-to-br from-violet-400 via-indigo-400 to-fuchsia-300" />
          <Sparkles className="relative size-4 text-white" />
        </span>
        AI Generation Hub
      </div>
      <div className="justify-self-center text-sm font-semibold text-slate-500 md:text-base">{crumb}</div>
      <div className="flex justify-end gap-3">
        <a
          href="/pricing"
          className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/72 px-4 py-3 shadow-soft"
        >
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-violet-100 to-indigo-100">
            <Sparkles className="size-4 text-violet-600" />
          </span>
          <span>
            <span className="block text-xs font-semibold text-slate-400">剩余次数</span>
            <span className="block text-xl font-semibold leading-5 text-ink">{balance}</span>
          </span>
          <span className="grid size-7 place-items-center rounded-lg bg-violet-600 text-white">
            <Plus className="size-4" />
          </span>
        </a>
        <button className="hidden items-center gap-2 rounded-full sm:flex">
          <span className="size-12 rounded-full bg-gradient-to-br from-slate-900 via-indigo-900 to-rose-200 shadow-soft" />
          <ChevronDown className="size-4 text-slate-700" />
        </button>
      </div>
    </div>
  );
}

function ChatHeader({
  meta,
  modelInfo,
}: {
  meta: ModeMeta;
  modelInfo: { name: string; detail: string };
}) {
  const ActiveIcon = meta.icon;

  return (
    <header className="shrink-0 border-b border-white/80 bg-white/68 px-5 py-3 md:px-7">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-2xl bg-violet-100 text-violet-600">
              <ActiveIcon className="size-5" />
            </span>
            <div>
              <h1 className="text-lg font-semibold text-ink">{meta.label}</h1>
              <p className="mt-1 text-sm font-semibold text-slate-400">{modelInfo.name} · {modelInfo.detail}</p>
            </div>
          </div>
        </div>
        <span className="hidden rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-500 sm:inline-flex">对话创作</span>
      </div>
    </header>
  );
}

function ChatTranscript({
  refNode,
  messages,
  isLoading,
  mode,
  quantity,
  scenes,
  onSaveProject,
  onCopyResult,
  onDownloadResult,
  saveMessage,
}: {
  refNode: RefObject<HTMLDivElement | null>;
  messages: ChatMessage[];
  isLoading: boolean;
  mode: CreatorType;
  quantity: number;
  scenes: string[];
  onSaveProject: (output?: GeneratedOutput | null) => void;
  onCopyResult: (output?: GeneratedOutput | null) => void;
  onDownloadResult: (output?: GeneratedOutput | null) => void;
  saveMessage: string;
}) {
  return (
    <div ref={refNode} className="min-h-0 flex-1 overflow-y-auto px-5 py-6 md:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
        {isLoading ? <ChatTranscriptSkeleton /> : messages.map((message) => (
          <ChatMessageBubble
            key={message.id}
            message={message}
            mode={message.mode || mode}
            quantity={quantity}
            scenes={scenes}
            onSaveProject={onSaveProject}
            onCopyResult={onCopyResult}
            onDownloadResult={onDownloadResult}
            saveMessage={saveMessage}
          />
        ))}
      </div>
    </div>
  );
}

function ChatMessageBubble({
  message,
  mode,
  quantity,
  scenes,
  onSaveProject,
  onCopyResult,
  onDownloadResult,
  saveMessage,
}: {
  message: ChatMessage;
  mode: CreatorType;
  quantity: number;
  scenes: string[];
  onSaveProject: (output?: GeneratedOutput | null) => void;
  onCopyResult: (output?: GeneratedOutput | null) => void;
  onDownloadResult: (output?: GeneratedOutput | null) => void;
  saveMessage: string;
}) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <article className="flex justify-end">
        <div className="max-w-[82%] rounded-[24px] bg-slate-950 px-5 py-4 text-white shadow-soft">
          <div className="mb-2 flex items-center justify-end gap-2 text-xs font-semibold text-white/50">
            <span>{message.time}</span>
            <span>我</span>
          </div>
          <p className="whitespace-pre-wrap text-sm leading-7 text-white/88">{message.text}</p>
          {message.assets?.length ? (
            <AttachmentPreviewGrid assets={message.assets} tone="dark" />
          ) : null}
        </div>
      </article>
    );
  }

  return (
    <article className="flex gap-3">
      <div className="relative mt-1 grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-white via-violet-100 to-indigo-200 shadow-soft">
        <span className="absolute inset-2 rounded-full bg-gradient-to-br from-violet-400 via-indigo-400 to-fuchsia-300" />
        <Sparkles className="relative size-4 text-white" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-400">
          <span className="text-ink">AI Generation Hub</span>
          <span>{message.time}</span>
          {message.modelName ? <span>{message.modelName}</span> : null}
          {message.status === "done" ? <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-600">完成</span> : null}
        </div>
        <div className="rounded-[24px] border border-line bg-white/86 p-5 shadow-sm">
          <AssistantMessageContent message={message} mode={mode} quantity={quantity} scenes={scenes} />
          {message.output ? (
            <ResultActionsV2
              compact
              textOnly={message.output.type === "text"}
              output={message.output}
              onCopyResult={onCopyResult}
              onDownloadResult={onDownloadResult}
              onSaveProject={onSaveProject}
              saveMessage={saveMessage}
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}

function AttachmentPreviewGrid({
  assets,
  tone = "light",
  compact = false,
  onRemove,
}: {
  assets: AssetOption[];
  tone?: "light" | "dark";
  compact?: boolean;
  onRemove?: (assetId: string) => void;
}) {
  if (!assets.length) {
    return null;
  }

  const dark = tone === "dark";

  return (
    <div className={compact ? "mt-2 flex flex-wrap gap-2" : `mt-3 grid gap-2 ${assets.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
      {assets.map((asset) => {
        const isImage = asset.type === "IMAGE" && asset.url.startsWith("/uploads/");
        const isVideo = asset.type === "VIDEO";
        const Icon = isVideo ? Video : ImageIcon;

        return (
          <div
            key={asset.id}
            className={`group relative overflow-hidden rounded-2xl border ${
              compact ? "flex min-w-0 max-w-full items-center" : ""
            } ${
              dark ? "border-white/10 bg-white/10" : "border-slate-100 bg-slate-50"
            }`}
          >
            <div className={`grid shrink-0 place-items-center bg-slate-100 ${compact ? "size-16" : "h-24"}`}>
              {isImage ? (
                <ImagePreview src={asset.url} alt={asset.name || "素材"} title={asset.name || "素材预览"} className="h-full w-full rounded-none" roundedClassName="rounded-none" />
              ) : (
                <Icon className={`size-7 ${dark ? "text-white/70" : "text-slate-500"}`} />
              )}
            </div>
            <div className={`flex min-w-0 items-center justify-between gap-2 px-3 py-2 ${compact ? "w-40" : ""}`}>
              <span className={`line-clamp-1 min-w-0 text-xs font-semibold ${dark ? "text-white/76" : "text-slate-600"}`}>
                {asset.name || asset.modelName || "参考素材"}
              </span>
              {onRemove ? (
                <button
                  type="button"
                  onClick={() => onRemove(asset.id)}
                  className={`grid size-6 shrink-0 place-items-center rounded-full ${dark ? "bg-white/10 text-white/70" : "bg-white text-slate-500"}`}
                  title="移除素材"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function AssistantMessageContent({
  message,
  mode,
  quantity,
  scenes,
}: {
  message: ChatMessage;
  mode: CreatorType;
  quantity: number;
  scenes: string[];
}) {
  if (message.status === "generating") {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Loader2 className="size-5 animate-spin text-violet-600" />
          <div>
            <h3 className="text-sm font-semibold text-ink">{message.title}</h3>
            <p className="mt-1 text-sm leading-6 text-slate-500">{message.text}</p>
          </div>
        </div>
        <div className="grid gap-2 text-xs font-semibold text-slate-500 md:grid-cols-3">
          <span className="rounded-2xl bg-slate-50 px-3 py-2">创建任务</span>
          <span className="rounded-2xl bg-violet-50 px-3 py-2 text-violet-600">模型生成中</span>
          <span className="rounded-2xl bg-slate-50 px-3 py-2">写入结果</span>
        </div>
      </div>
    );
  }

  if (message.status === "error") {
    return (
      <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4">
        <h3 className="text-sm font-semibold text-rose-700">{message.title || "生成失败"}</h3>
        <p className="mt-2 text-sm leading-6 text-rose-600">{message.text}</p>
      </div>
    );
  }

  const output = message.output;
  if (!output) {
    return <p className="text-sm leading-7 text-slate-600">{message.text}</p>;
  }

  if (output.type === "text") {
    return (
      <div>
        <h3 className="mb-3 text-sm font-semibold text-ink">{message.title || output.title}</h3>
        <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-5">
          <pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-slate-700">{output.text}</pre>
        </div>
      </div>
    );
  }

  if (output.type === "video") {
    return (
      <div className="grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
        {output.url?.startsWith("/uploads/") ? (
          <video src={output.url} controls className="min-h-64 w-full rounded-2xl bg-slate-950 object-contain" />
        ) : (
          <div className={`relative min-h-64 rounded-2xl ${scenes[0] || "art-house"}`}>
            <span className="absolute inset-0 grid place-items-center">
              <span className="grid size-16 place-items-center rounded-full bg-white/82 text-slate-800 backdrop-blur-md">
                <PlayCircle className="size-8" />
              </span>
            </span>
          </div>
        )}
        <p className="text-sm leading-7 text-slate-600">{output.text || message.text}</p>
      </div>
    );
  }

  if (output.type === "audio") {
    return (
      <div>
        <div className="rounded-2xl border border-violet-100 bg-violet-50/70 p-4">
          <div className="art-wave h-24 rounded-xl" />
          {output.url?.startsWith("/uploads/") ? (
            <audio src={output.url} controls className="mt-4 w-full" />
          ) : null}
        </div>
        <p className="mt-3 text-sm leading-7 text-slate-600">{output.text || message.text}</p>
      </div>
    );
  }

  return <ImageResultPreview output={output} quantity={output.quantity ?? quantity} scenes={scenes} fallbackText={message.text} />;
}

function ImageResultPreview({
  output,
  quantity,
  scenes,
  fallbackText,
}: {
  output: GeneratedOutput;
  quantity: number;
  scenes: string[];
  fallbackText: string;
}) {
  const imageUrls = (output.urls?.length ? output.urls : output.url ? [output.url] : []).filter((url) => url.startsWith("/uploads/"));

  if (imageUrls.length) {
    return (
      <div>
        <div className="grid gap-3 md:grid-cols-2">
          {imageUrls.slice(0, Math.min(quantity, imageUrls.length, 4)).map((url, index) => (
            <figure key={url} className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
              <div className="grid size-[200px] place-items-center overflow-hidden bg-slate-50">
                <ImagePreview src={url} alt={`${output.title || "生成图片"} ${index + 1}`} title={`${output.title || "生成图片"} ${index + 1}`} fit="contain" className="h-full w-full" />
              </div>
              {imageUrls.length > 1 ? (
                <figcaption className="px-3 py-2 text-xs font-semibold text-slate-500">生成图 {index + 1}</figcaption>
              ) : null}
            </figure>
          ))}
        </div>
        <p className="mt-3 text-sm leading-7 text-slate-600">{output.text || fallbackText}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="grid gap-3 md:grid-cols-2">
        {Array.from({ length: Math.min(quantity, 4) }).map((_, index) => (
          <figure key={index} className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <div className={`h-52 ${scenes[index % scenes.length] || "art-castle"}`} />
            <figcaption className="flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-500">
              <span>生成图 {index + 1}</span>
              <span>{index === 0 ? "主结果" : "备选"}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-3 text-sm leading-7 text-slate-600">{output.text || fallbackText}</p>
    </div>
  );
}

function ChatComposer({
  mode,
  prompt,
  placeholder,
  selectedTemplate,
  templates,
  showTemplatePanel,
  fields,
  values,
  selectedAssets,
  onAssetsChange,
  isGenerating,
  insufficientCredits,
  cost,
  models,
  modelId,
  ratio,
  ratioOptions,
  parameterLabel,
  quantity,
  maxQuantity,
  capabilities,
  unit,
  canUseAssets,
  showAssetPanel,
  onModeChange,
  onModelChange,
  onRatioChange,
  onQuantityChange,
  onTemplateChange,
  onPromptChange,
  onAssetRemove,
  onToggleAssetPanel,
  onTemplateApply,
  onTemplateClear,
  onToggleTemplatePanel,
  onGenerate,
}: {
  mode: CreatorType;
  prompt: string;
  placeholder: string;
  selectedTemplate?: CreatorTemplate;
  templates: CreatorTemplate[];
  showTemplatePanel: boolean;
  fields?: TemplateField[];
  values: TemplateInputValues;
  selectedAssets: AssetOption[];
  onAssetsChange: (assets: AssetOption[]) => void;
  isGenerating: boolean;
  insufficientCredits: boolean;
  cost: number;
  models: CreatorModel[];
  modelId: string;
  ratio: string;
  ratioOptions: string[];
  parameterLabel: string;
  quantity: number;
  maxQuantity: number;
  capabilities: WorkspaceCapabilities;
  unit: string;
  canUseAssets: boolean;
  showAssetPanel: boolean;
  onModeChange: (mode: CreatorType) => void;
  onModelChange: (id: string) => void;
  onRatioChange: (ratio: string) => void;
  onQuantityChange: (quantity: number) => void;
  onTemplateChange: (values: TemplateInputValues) => void;
  onPromptChange: (value: string) => void;
  onAssetRemove: (assetId: string) => void;
  onToggleAssetPanel: () => void;
  onTemplateApply: (template: CreatorTemplate) => void;
  onTemplateClear: () => void;
  onToggleTemplatePanel: () => void;
  onGenerate: () => void;
}) {
  const selectedModel = models.find((item) => item.id === modelId) || getModelById(modelId);
  const [showModelPanel, setShowModelPanel] = useState(false);
  const canChangeQuantity = isCapabilityEnabled(capabilities, "quantity");

  return (
    <form
      className="relative shrink-0 border-t border-white/80 bg-white/82 p-3 md:p-4"
      onSubmit={(event) => {
        event.preventDefault();
        onGenerate();
      }}
    >
      <div className="pointer-events-none absolute inset-x-4 bottom-[calc(100%-0.5rem)] z-30">
        {showTemplatePanel ? (
          <FloatingDockPanel>
            <TemplatePicker templates={templates} activeTemplateId={selectedTemplate?.id} mode={mode} onApply={onTemplateApply} />
          </FloatingDockPanel>
        ) : null}
        {showModelPanel ? (
          <FloatingDockPanel>
            <ModelPickerPanel
              models={models}
              selectedModelId={modelId}
              onSelect={(id) => {
                onModelChange(id);
                setShowModelPanel(false);
              }}
            />
          </FloatingDockPanel>
        ) : null}
        {canUseAssets && showAssetPanel && (mode === "IMAGE" || mode === "VIDEO") ? (
          <FloatingDockPanel>
            <MediaAssetInput mode={mode} capabilities={capabilities} selectedAssets={selectedAssets} onChange={onAssetsChange} compact />
          </FloatingDockPanel>
        ) : null}
      </div>
      <div className="rounded-[24px] border border-slate-100 bg-white p-3 shadow-sm">
        {fields?.length ? <TemplateForm fields={fields} values={values} onChange={onTemplateChange} /> : null}
        <AttachmentPreviewGrid assets={selectedAssets} compact onRemove={onAssetRemove} />
        <textarea
          value={prompt}
          onChange={(event) => onPromptChange(event.target.value)}
          placeholder={placeholder}
          className={`${fields?.length ? "min-h-12" : "min-h-20"} w-full resize-none border-0 bg-transparent px-1 text-base leading-8 text-slate-700 outline-none placeholder:text-slate-400`}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 overflow-visible">
            <div className="flex shrink-0 items-center gap-1 rounded-2xl bg-slate-100 p-1">
              {modeOrder.map((item) => {
                const Icon = modeMeta[item].icon;
                const active = item === mode;
                return (
                  <button
                    key={item}
                    type="button"
                    title={modeMeta[item].label}
                    onClick={() => onModeChange(item)}
                    className={`grid size-9 place-items-center rounded-xl transition ${active ? "bg-white text-violet-600 shadow-sm" : "text-slate-500 hover:text-violet-600"}`}
                  >
                    <Icon className="size-4" />
                  </button>
                );
              })}
            </div>
            <ModelPickerButton model={selectedModel} open={showModelPanel} onClick={() => setShowModelPanel((open) => !open)} />
            <button
              type="button"
              title="选择模板"
              onClick={onToggleTemplatePanel}
              className={`inline-flex h-10 max-w-[220px] shrink-0 items-center gap-2 rounded-2xl px-3 text-xs font-semibold ${
                showTemplatePanel || selectedTemplate ? "bg-violet-100 text-violet-700" : "bg-slate-100 text-slate-600"
              }`}
            >
              <Sparkles className="size-4" />
              <span className="truncate">{selectedTemplate ? `模板：${selectedTemplate.name}` : "选择模板"}</span>
            </button>
            {selectedTemplate ? (
              <button
                type="button"
                onClick={onTemplateClear}
                title="清除模板"
                className="grid size-10 shrink-0 place-items-center rounded-2xl bg-slate-100 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <X className="size-4" />
              </button>
            ) : null}
            {ratioOptions.length ? (
              <MiniControl label={parameterLabel}>
                <MiniSegmented value={ratio} options={ratioOptions} onChange={onRatioChange} />
              </MiniControl>
            ) : null}
            {canChangeQuantity ? <MiniStepper value={quantity} max={maxQuantity} unit={unit} onChange={onQuantityChange} /> : null}
            {canUseAssets ? (
              <button
                type="button"
                onClick={onToggleAssetPanel}
                className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-2xl px-3 text-xs font-semibold ${
                  showAssetPanel || selectedAssets.length ? "bg-violet-100 text-violet-700" : "bg-slate-100 text-slate-600"
                }`}
              >
                <FolderOpen className="size-4" />
                素材库/上传 {selectedAssets.length ? selectedAssets.length : ""}
              </button>
            ) : null}
            <ModelCapabilitySummary capabilities={capabilities} mode={mode} />
          </div>
          <button
            type="submit"
            disabled={isGenerating || insufficientCredits}
            className="inline-flex h-12 min-w-32 items-center justify-center gap-2 rounded-2xl bg-violet-600 px-6 text-sm font-semibold text-white shadow-studio disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isGenerating ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}
            {isGenerating ? "生成中" : insufficientCredits ? "余额不足" : `生成 · ${cost}积分`}
          </button>
        </div>
      </div>
    </form>
  );
}

function TemplatePicker({
  templates,
  activeTemplateId,
  mode,
  onApply,
}: {
  templates: CreatorTemplate[];
  activeTemplateId?: string;
  mode: CreatorType;
  onApply: (template: CreatorTemplate) => void;
}) {
  if (!templates.length) {
    return (
      <div className="mb-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-500">
        当前还没有{modeMeta[mode].label}模板，可以直接输入提示词生成。
      </div>
    );
  }

  return (
    <div className="mb-3 border-y border-slate-100 py-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500">仅显示{modeMeta[mode].label}模板</span>
        <span className="rounded-full bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-400">{templates.length} 个</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {templates.slice(0, 6).map((template) => {
          const Icon = modeMeta[template.type].icon;
          const active = template.id === activeTemplateId;

          return (
            <button
              key={template.id}
              type="button"
              title={`应用模板：${template.name}`}
              onClick={() => onApply(template)}
              className={`min-w-0 rounded-2xl border p-3 text-left transition ${
                active ? "border-violet-200 bg-violet-50" : "border-slate-100 bg-white hover:border-violet-100 hover:bg-violet-50/50"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`grid size-8 shrink-0 place-items-center rounded-xl ${active ? "bg-white text-violet-600" : "bg-white text-slate-500"}`}>
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-ink">{template.name}</div>
                  <div className="mt-0.5 truncate text-[11px] font-semibold text-slate-400">{modeMeta[template.type].label}</div>
                </div>
              </div>
              <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{template.description}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function FloatingDockPanel({ children }: { children: ReactNode }) {
  return (
    <div className="workspace-floating-panel-enter pointer-events-auto mx-auto mb-3 max-h-[46vh] w-full max-w-5xl overflow-y-auto rounded-[24px] border border-white/80 bg-white/94 p-3 shadow-[0_24px_90px_rgba(89,94,134,0.18)] backdrop-blur-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {children}
    </div>
  );
}

function ModelCapabilitySummary({ capabilities, mode }: { capabilities: WorkspaceCapabilities; mode: CreatorType }) {
  const supportedInputs = [
    capabilities.supportsReferenceImage ? "参考图" : "",
    capabilities.supportsReferenceVideo ? "参考视频" : "",
  ].filter(Boolean);
  const ratios = capabilities.aspectRatios?.length ? `${capabilities.aspectRatios.length} 个比例` : "";

  if (mode !== "IMAGE" && mode !== "VIDEO") {
    return null;
  }

  return (
    <div className="flex h-10 shrink-0 items-center gap-1.5 rounded-2xl bg-slate-50 px-3 text-[11px] font-semibold text-slate-400">
      <Settings2 className="size-3.5 text-slate-500" />
      <span>{ratios || "固定比例"}</span>
      <span>·</span>
      <span>{supportedInputs.length ? supportedInputs.join("/") : "纯文本输入"}</span>
    </div>
  );
}

function StatusPill({ label, value, tone }: { label: string; value: string; tone: "slate" | "violet" | "rose" }) {
  const toneClassName = {
    slate: "bg-slate-50 text-slate-600",
    violet: "bg-violet-50 text-violet-700",
    rose: "bg-rose-50 text-rose-600",
  }[tone];

  return (
    <div className={`min-w-0 rounded-2xl px-3 py-2 ${toneClassName}`}>
      <div className="text-[11px] font-semibold opacity-70">{label}</div>
      <div className="mt-0.5 truncate text-xs font-semibold">{value}</div>
    </div>
  );
}

function ModelPickerButton({ model, open, onClick }: { model: CreatorModel; open: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      title="选择模型"
      onClick={onClick}
      className={`flex min-h-12 w-[320px] shrink-0 items-center justify-between gap-3 rounded-2xl border px-3 py-2 text-left transition ${
        open ? "border-violet-200 bg-violet-50 text-violet-700" : "border-slate-100 bg-white text-ink hover:border-violet-100 hover:bg-violet-50/40"
      }`}
    >
      <span className="min-w-0">
        <span className="block whitespace-normal text-xs font-semibold leading-4">{model.name}</span>
        <span className="mt-0.5 block text-[11px] font-semibold leading-4 text-slate-400">
          {model.vendor} · {model.pricePerUse} 积分/次
        </span>
      </span>
      <ChevronDown className={`size-4 shrink-0 text-slate-400 transition ${open ? "rotate-180 text-violet-600" : ""}`} />
    </button>
  );
}

function ModelPickerPanel({
  models,
  selectedModelId,
  onSelect,
}: {
  models: CreatorModel[];
  selectedModelId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="mb-3 grid gap-2 border-y border-slate-100 py-3 md:grid-cols-2">
      {models.map((model) => {
        const active = model.id === selectedModelId;
        const capabilities = getModelCapabilities(model);

        return (
          <button
            key={model.id}
            type="button"
            title={`选择模型：${model.name}`}
            onClick={() => onSelect(model.id)}
            className={`rounded-2xl border p-3 text-left transition ${
              active ? "border-violet-200 bg-violet-50" : "border-slate-100 bg-white hover:border-violet-100 hover:bg-violet-50/40"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold leading-5 text-ink">{model.name}</div>
                <div className="mt-1 text-xs font-semibold text-slate-400">{model.vendor}</div>
              </div>
              {active ? (
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-violet-600">
                  <Check className="size-4" />
                </span>
              ) : null}
            </div>
            <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{model.description}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-500">
              <span className="rounded-full bg-white px-2.5 py-1">{model.pricePerUse} 积分/次</span>
              <span className="rounded-full bg-white px-2.5 py-1">速度 {model.speed}</span>
              <span className="rounded-full bg-white px-2.5 py-1">定位 {model.quality}</span>
              {capabilities.aspectRatios?.length ? (
                <span className="rounded-full bg-white px-2.5 py-1">比例 {capabilities.aspectRatios.join(" / ")}</span>
              ) : null}
              {capabilities.acceptedAssetTypes?.length ? (
                <span className="rounded-full bg-white px-2.5 py-1">素材 {capabilities.acceptedAssetTypes.join(" / ")}</span>
              ) : null}
              <span className="rounded-full bg-white px-2.5 py-1">{model.inputTypes.join(" / ")} → {model.outputType}</span>
              {model.isRecommended ? <span className="rounded-full bg-violet-100 px-2.5 py-1 text-violet-600">推荐</span> : null}
            </div>
          </button>
        );
      })}
    </div>
  );
}

function MiniControl({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex shrink-0 items-center gap-1.5 rounded-2xl bg-slate-50 px-2">
      <span className="text-[11px] font-semibold text-slate-400">{label}</span>
      {children}
    </div>
  );
}

function MiniSegmented({ value, options, onChange }: { value: string; options: string[]; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((state) => !state)}
        className={`flex h-10 min-w-16 items-center justify-between gap-2 rounded-xl px-3 text-xs font-semibold transition ${
          open ? "bg-violet-100 text-violet-700" : "bg-white text-slate-700 shadow-sm hover:text-violet-700"
        }`}
      >
        <span>{value}</span>
        <ChevronDown className={`size-3.5 text-slate-400 transition ${open ? "rotate-180 text-violet-600" : ""}`} />
      </button>
      {open ? (
        <div className="workspace-mini-popover-enter absolute bottom-[calc(100%+0.5rem)] left-1/2 z-40 grid min-w-28 gap-1 rounded-2xl border border-white/80 bg-white/95 p-1.5 shadow-[0_18px_60px_rgba(89,94,134,0.18)] backdrop-blur-2xl">
          {options.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                onChange(option);
                setOpen(false);
              }}
              className={`h-9 rounded-xl px-3 text-left text-xs font-semibold transition ${
                value === option ? "bg-violet-100 text-violet-700" : "text-slate-600 hover:bg-slate-50 hover:text-violet-700"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function MiniStepper({ value, max, unit, onChange }: { value: number; max: number; unit: string; onChange: (value: number) => void }) {
  return (
    <div className="flex h-10 shrink-0 items-center gap-2 rounded-2xl bg-slate-100 px-2 text-xs font-semibold text-ink">
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} className="grid size-7 place-items-center rounded-xl bg-white text-slate-500">
        -
      </button>
      <span className="min-w-10 text-center">
        {value}
        {unit}
      </span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} className="grid size-7 place-items-center rounded-xl bg-white text-violet-600">
        +
      </button>
    </div>
  );
}

function SessionSettings({
  models,
  modelId,
  onModelChange,
  ratio,
  ratioOptions,
  onRatioChange,
  quantity,
  onQuantityChange,
  quality,
  onQualityChange,
  cost,
  balance,
  unit,
  isGenerating,
  insufficientCredits,
  onSimulateFailure,
}: {
  models: CreatorModel[];
  modelId: string;
  onModelChange: (id: string) => void;
  ratio: string;
  ratioOptions: string[];
  onRatioChange: (ratio: string) => void;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  quality: "标准" | "高清";
  onQualityChange: (quality: "标准" | "高清") => void;
  cost: number;
  balance: number;
  unit: string;
  isGenerating: boolean;
  insufficientCredits: boolean;
  onSimulateFailure: () => void;
}) {
  const selectedModel = getModelById(modelId);
  const info = cleanModelNames[selectedModel.id] || { name: selectedModel.name, detail: `${selectedModel.pricePerUse} credits / use` };

  return (
    <aside className="hidden flex-col gap-4 rounded-[30px] border border-white/80 bg-white/72 p-5 shadow-soft backdrop-blur-2xl xl:flex">
      <div>
        <h2 className="text-base font-semibold text-ink">创作设置</h2>
        <p className="mt-1 text-sm leading-6 text-slate-500">{info.detail}</p>
      </div>
      <ControlGroup label="模型">
        <select
          value={modelId}
          onChange={(event) => onModelChange(event.target.value)}
          className="h-12 w-full rounded-2xl border border-slate-100 bg-white px-4 text-sm font-semibold text-ink outline-none"
        >
          {models.map((item) => (
            <option key={item.id} value={item.id}>
              {(cleanModelNames[item.id] || { name: item.name }).name}
            </option>
          ))}
        </select>
      </ControlGroup>
      <ControlGroup label="比例/长度">
        <Segmented value={ratio} options={ratioOptions} onChange={onRatioChange} />
      </ControlGroup>
      <ControlGroup label="数量">
        <Stepper value={quantity} unit={unit} onChange={onQuantityChange} />
      </ControlGroup>
      <ControlGroup label="质量">
        <Segmented value={quality} options={["标准", "高清"]} onChange={(value) => onQualityChange(value as "标准" | "高清")} />
      </ControlGroup>
      <div className="rounded-3xl bg-white p-4 text-sm shadow-sm">
        <div className="flex justify-between text-slate-500">
          <span>本次消耗</span>
          <span className="font-semibold text-ink">{cost} 次</span>
        </div>
        <div className="mt-3 flex justify-between text-slate-500">
          <span>剩余次数</span>
          <span className={`font-semibold ${insufficientCredits ? "text-rose-600" : "text-ink"}`}>{balance}</span>
        </div>
      </div>
      <button
        type="button"
        onClick={onSimulateFailure}
        disabled={isGenerating}
        className="rounded-2xl border border-line bg-white px-4 py-3 text-sm font-semibold text-slate-500 disabled:opacity-50"
      >
        模拟失败退款
      </button>
    </aside>
  );
}

function PromptMessage({
  prompt,
  placeholder,
  selectedTemplateName,
  fields,
  values,
  onTemplateChange,
  onPromptChange,
}: {
  prompt: string;
  placeholder: string;
  selectedTemplateName?: string;
  fields?: TemplateField[];
  values: TemplateInputValues;
  onTemplateChange: (values: TemplateInputValues) => void;
  onPromptChange: (value: string) => void;
}) {
  return (
    <div className="flex gap-4">
      <div className="size-10 shrink-0 rounded-full bg-gradient-to-br from-slate-900 via-indigo-900 to-rose-200 shadow-soft" />
      <div className="min-w-0 flex-1">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="font-semibold text-ink">Aurorina</span>
          <span className="text-sm font-semibold text-slate-400">10:30 AM</span>
          {selectedTemplateName ? (
            <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-600">{selectedTemplateName}</span>
          ) : null}
        </div>
        {fields?.length ? <TemplateForm fields={fields} values={values} onChange={onTemplateChange} /> : null}
        <textarea
          value={prompt}
          onChange={(event) => onPromptChange(event.target.value)}
          placeholder={placeholder}
          className="min-h-[72px] w-full resize-none border-0 bg-transparent text-base leading-8 text-slate-700 outline-none placeholder:text-slate-400"
        />
      </div>
    </div>
  );
}

function MediaAssetInput({
  mode,
  capabilities,
  selectedAssets,
  onChange,
  compact = false,
}: {
  mode: "IMAGE" | "VIDEO";
  capabilities: WorkspaceCapabilities;
  selectedAssets: AssetOption[];
  onChange: (assets: AssetOption[]) => void;
  compact?: boolean;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [assets, setAssets] = useState<AssetOption[]>([]);
  const [folders, setFolders] = useState<AssetFolderOption[]>([]);
  const [uploadFolderId, setUploadFolderId] = useState("");
  const [previewAsset, setPreviewAsset] = useState<AssetOption | null>(null);
  const [message, setMessage] = useState("");
  const allowedTypes = useMemo(() => allowedReferenceAssetTypes(capabilities), [capabilities]);
  const accept = allowedTypes.includes("VIDEO")
    ? "image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
    : "image/jpeg,image/png,image/webp";
  const panelClassName = compact
    ? "max-h-[34vh] shrink-0 overflow-y-auto rounded-3xl border border-violet-100 bg-white/70 p-3 shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    : "ml-14 mt-5 rounded-3xl border border-violet-100 bg-white/60 p-4 shadow-sm";
  const thumbHeightClass = compact ? "h-16" : "h-24";

  useEffect(() => {
    let ignore = false;
    const type = mode === "IMAGE" ? "IMAGE" : "ALL";
    const params = new URLSearchParams({
      source: "UPLOADED",
      type,
      order: "desc",
    });

    async function loadAssets() {
      const response = await fetch(`/api/assets?${params.toString()}`);
      const data = await response.json();

      if (!ignore && response.ok) {
        setAssets((data.assets || []).filter((asset: AssetOption) => allowedTypes.includes(asset.type as "IMAGE" | "VIDEO")).slice(0, 12));
      }
    }

    loadAssets().catch(() => setMessage("素材读取失败，请稍后重试。"));

    return () => {
      ignore = true;
    };
  }, [allowedTypes, mode]);

  useEffect(() => {
    let ignore = false;

    async function loadFolders() {
      const response = await fetch("/api/assets/folders");
      const data = await response.json();

      if (!ignore && response.ok) {
        setFolders((data.folders || []).map((folder: { id: string; name: string }) => ({ id: folder.id, name: folder.name })));
      }
    }

    loadFolders().catch(() => setMessage("文件夹读取失败，上传素材会保存到默认位置。"));

    return () => {
      ignore = true;
    };
  }, []);

  function toggleAsset(asset: AssetOption) {
    const selected = selectedAssets.some((item) => item.id === asset.id);

    if (selected) {
      onChange(selectedAssets.filter((item) => item.id !== asset.id));
      return;
    }

    onChange([...selectedAssets, asset].slice(-(capabilities.maxReferenceAssets || 4)));
  }

  async function uploadAsset(file: File) {
    const fileAssetType = file.type.startsWith("video/") ? "VIDEO" : "IMAGE";
    if (!allowedTypes.includes(fileAssetType)) {
      setMessage(fileAssetType === "VIDEO" ? "当前模型不支持视频素材输入。" : "当前模型不支持图片素材输入。");
      return;
    }

    const uploadError = getAssetUploadError(file, mode);
    if (uploadError) {
      setMessage(uploadError);
      return;
    }

    setMessage("正在上传素材...");
    const formData = new FormData();
    formData.append("file", file);
    if (uploadFolderId) {
      formData.append("folderId", uploadFolderId);
    }

    const response = await fetch("/api/assets/upload", {
      method: "POST",
      body: formData,
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.ok) {
      setMessage(result.error === "UNSUPPORTED_FILE_TYPE" ? "当前模式不支持这个文件类型。" : "上传失败，请检查格式和大小。");
      return;
    }

    const nextAsset: AssetOption = {
      id: result.asset.id,
      type: result.asset.type,
      source: result.asset.source,
      url: result.asset.url,
      name: result.asset.name || file.name,
      createdAt: result.asset.createdAt,
      folderName: folders.find((folder) => folder.id === uploadFolderId)?.name || null,
      modelName: null,
    };

    setAssets((items) => [nextAsset, ...items].filter((asset) => allowedTypes.includes(asset.type as "IMAGE" | "VIDEO")).slice(0, 12));
    onChange([...selectedAssets.filter((asset) => asset.id !== nextAsset.id), nextAsset].slice(-(capabilities.maxReferenceAssets || 4)));
    setMessage("素材已上传并选中。");
  }

  return (
    <section className={panelClassName}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h3 className="text-sm font-semibold text-ink">{mode === "IMAGE" ? "图片素材输入" : "视频素材输入"}</h3>
          <p className="mt-1 text-xs text-slate-500">
            {mode === "IMAGE" ? "可选择参考图、商品图或风格图。" : "可选择首帧图、参考图或视频素材。"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-white"
        >
          <Upload className="size-4" />
          本地上传
        </button>
        <select
          value={uploadFolderId}
          onChange={(event) => setUploadFolderId(event.target.value)}
          className="h-9 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-slate-600 outline-none focus:border-brand"
          title="上传保存到"
        >
          <option value="">保存到：全部文件夹</option>
          {folders.map((folder) => (
            <option key={folder.id} value={folder.id}>
              保存到：{folder.name}
            </option>
          ))}
        </select>
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              uploadAsset(file);
            }
            event.currentTarget.value = "";
          }}
        />
      </div>

      {selectedAssets.length ? (
        <div className="mt-3 rounded-2xl bg-violet-50/70 p-3">
          <div className="mb-2 text-xs font-semibold text-violet-700">已选素材</div>
          <div className="flex flex-wrap gap-2">
          {selectedAssets.map((asset) => (
            <button
              key={asset.id}
              type="button"
              onClick={() => toggleAsset(asset)}
              className="inline-flex max-w-full items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-violet-600 shadow-sm"
              title="点击移除"
            >
              <X className="size-3.5" />
              <span className="line-clamp-1">{asset.name || asset.modelName || asset.url}</span>
            </button>
          ))}
          </div>
        </div>
      ) : null}

      <div className={`${compact ? "mt-3" : "mt-4"} grid gap-2 sm:grid-cols-2 lg:grid-cols-4`}>
        {assets.length ? (
          assets.map((asset) => {
            const selected = selectedAssets.some((item) => item.id === asset.id);
            const Icon = asset.type === "VIDEO" ? Video : ImageIcon;

            return (
              <div
                key={asset.id}
                className={`overflow-hidden rounded-2xl border bg-white text-left transition ${
                  selected ? "border-brand ring-2 ring-violet-100" : "border-line hover:border-slate-300"
                }`}
              >
                <button type="button" onClick={() => toggleAsset(asset)} className="block w-full text-left">
                  <div className={`relative grid ${thumbHeightClass} place-items-center bg-slate-100`}>
                  {asset.type === "IMAGE" && asset.url.startsWith("/uploads/") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={asset.url} alt={asset.name || "素材"} className="h-full w-full object-cover" />
                  ) : (
                    <Icon className="size-7 text-slate-500" />
                  )}
                  <span className="absolute left-2 top-2 rounded-md bg-white/80 px-2 py-1 text-[11px] font-semibold text-slate-600">
                    我的素材
                  </span>
                  {selected ? (
                    <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-violet-600 text-white">
                      <Check className="size-3.5" />
                    </span>
                  ) : null}
                  </div>
                </button>
                <div className={compact ? "p-2" : "p-3"}>
                  <p className="line-clamp-1 text-xs font-semibold text-ink">{asset.name || asset.modelName || "素材"}</p>
                  <p className="mt-1 line-clamp-1 text-[11px] text-slate-400">{asset.folderName || new Date(asset.createdAt).toLocaleDateString("zh-CN")}</p>
                  <div className={`${compact ? "mt-2" : "mt-3"} flex gap-2`}>
                    <button
                      type="button"
                      onClick={() => toggleAsset(asset)}
                      className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold ${
                        selected ? "bg-violet-100 text-violet-700" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {selected ? "取消选择" : "选择"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewAsset(asset)}
                      className="grid size-8 place-items-center rounded-lg bg-slate-100 text-slate-600"
                      title="预览"
                    >
                      <Maximize2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className={`col-span-full flex ${compact ? "min-h-16" : "min-h-24"} items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-white/60 text-sm text-slate-500`}>
            <FolderOpen className="size-4" />
            暂无可选素材，可以先本地上传。
          </div>
        )}
      </div>

      {message ? <p className="mt-3 text-xs font-semibold text-slate-500">{message}</p> : null}

      {previewAsset ? <AssetPreviewModal asset={previewAsset} onClose={() => setPreviewAsset(null)} /> : null}
    </section>
  );
}

function AssetPreviewModal({ asset, onClose }: { asset: AssetOption; onClose: () => void }) {
  const isImage = asset.type === "IMAGE" && asset.url.startsWith("/uploads/");
  const isVideo = asset.type === "VIDEO" && asset.url.startsWith("/uploads/");

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-6 backdrop-blur-sm">
      <div className="w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-[0_30px_120px_rgba(15,23,42,0.28)]">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-ink">{asset.name || "素材预览"}</h3>
            <p className="mt-1 text-xs text-slate-500">{asset.folderName || new Date(asset.createdAt).toLocaleString("zh-CN")}</p>
          </div>
          <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-full bg-slate-100 text-slate-600">
            <X className="size-4" />
          </button>
        </div>
        <div className="grid min-h-[360px] place-items-center bg-slate-100">
          {isImage ? (
            <ImagePreview src={asset.url} alt={asset.name || "素材预览"} title={asset.name || "素材预览"} fit="contain" className="h-full max-h-[66vh] w-full rounded-none" roundedClassName="rounded-none" />
          ) : isVideo ? (
            <video src={asset.url} controls className="max-h-[66vh] w-full bg-black" />
          ) : (
            <div className="text-center text-sm text-slate-500">
              <Video className="mx-auto mb-3 size-10" />
              当前素材暂不支持内嵌预览
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ResultMessage({
  mode,
  meta,
  modelInfo,
  quantity,
  output,
  isGenerating,
  errorMessage,
  onSaveProject,
  onCopyResult,
  onDownloadResult,
  saveMessage,
}: {
  mode: CreatorType;
  meta: ModeMeta;
  modelInfo: { name: string; detail: string };
  quantity: number;
  output: GeneratedOutput | null;
  isGenerating: boolean;
  errorMessage: string;
  onSaveProject: () => void;
  onCopyResult: () => void;
  onDownloadResult: () => void;
  saveMessage: string;
}) {
  return (
    <div className="mt-10 flex gap-4">
      <div className="relative grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-white via-violet-100 to-indigo-200 shadow-soft">
        <span className="absolute inset-2 rounded-full bg-gradient-to-br from-violet-400 via-indigo-400 to-fuchsia-300" />
        <Sparkles className="relative size-4 text-white" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <span className="font-semibold text-ink">AI Generation Hub</span>
          <span className="text-sm font-semibold text-slate-400">10:31 AM · {modelInfo.name}</span>
          {output ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-600">
              <Check className="size-4" />
              生成完成
            </span>
          ) : null}
        </div>

        {isGenerating ? (
          <div className="grid min-h-[300px] place-items-center rounded-3xl bg-slate-50/70">
            <div className="text-center">
              <Loader2 className="mx-auto size-10 animate-spin text-violet-600" />
              <p className="mt-4 font-semibold text-ink">正在生成 {meta.label}</p>
              <p className="mt-2 text-sm text-slate-500">保持窗口打开，结果会自动写入素材库。</p>
            </div>
          </div>
        ) : errorMessage ? (
          <div className="rounded-3xl border border-rose-100 bg-rose-50/80 p-6">
            <h3 className="text-lg font-semibold text-rose-700">生成失败</h3>
            <p className="mt-3 text-sm leading-6 text-rose-600">{errorMessage}</p>
          </div>
        ) : (
          <ResultSurface
            mode={mode}
            scenes={meta.resultScenes}
            quantity={quantity}
            output={output}
            onSaveProject={onSaveProject}
            onCopyResult={onCopyResult}
            onDownloadResult={onDownloadResult}
            saveMessage={saveMessage}
          />
        )}
      </div>
    </div>
  );
}

function ResultSurface({
  mode,
  scenes,
  quantity,
  output,
  onSaveProject,
  onCopyResult,
  onDownloadResult,
  saveMessage,
}: {
  mode: CreatorType;
  scenes: string[];
  quantity: number;
  output: GeneratedOutput | null;
  onSaveProject: () => void;
  onCopyResult: () => void;
  onDownloadResult: () => void;
  saveMessage: string;
}) {
  if (mode === "TEXT") {
    return (
      <div className="rounded-3xl bg-slate-950 p-6 text-white shadow-soft">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h3 className="text-lg font-semibold">{output?.title || "文本稿件预览"}</h3>
          <FileText className="size-5 text-violet-200" />
        </div>
        <pre className="min-h-[260px] whitespace-pre-wrap text-sm leading-7 text-white/82">
          {output?.text ||
            "生成后这里会展示标题、正文、脚本或营销文案。文本工作台优先保留可复制、可保存、可继续改写的阅读体验。"}
        </pre>
        <ResultActionsV2 textOnly output={output} onCopyResult={onCopyResult} onDownloadResult={onDownloadResult} onSaveProject={onSaveProject} saveMessage={saveMessage} />
      </div>
    );
  }

  if (mode === "VOICE") {
    return (
      <div className="rounded-3xl bg-white/64 p-6 shadow-soft">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-ink">{output?.title || "音频片段预览"}</h3>
            <p className="mt-2 text-sm text-slate-500">{output ? "已生成一段配音，可播放、下载并保存到项目。" : "生成后会展示播放器、波形和文案摘要。"}</p>
          </div>
          <button className="grid size-14 place-items-center rounded-full bg-violet-600 text-white shadow-studio">
            <PlayCircle className="size-7" />
          </button>
        </div>
        <div className="mt-6 rounded-3xl border border-violet-100 bg-violet-50/70 p-4">
          <div className="art-wave h-32 rounded-2xl" />
          {output?.url?.startsWith("/uploads/") ? (
            <audio src={output.url} controls className="mt-4 w-full" />
          ) : null}
        </div>
        <p className="mt-4 line-clamp-3 text-sm leading-6 text-slate-600">{output?.text || "等待生成音频..."}</p>
        <ResultActionsV2 output={output} onCopyResult={onCopyResult} onDownloadResult={onDownloadResult} onSaveProject={onSaveProject} saveMessage={saveMessage} />
      </div>
    );
  }

  if (mode === "VIDEO") {
    return (
      <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        {output?.url?.startsWith("/uploads/") ? (
          <video src={output.url} controls className="min-h-[360px] w-full rounded-3xl bg-slate-950 object-contain shadow-soft" />
        ) : (
          <div className={`relative min-h-[360px] rounded-3xl ${scenes[0] || "art-house"} shadow-soft`}>
            <span className="absolute inset-0 grid place-items-center">
              <span className="grid size-20 place-items-center rounded-full bg-white/82 text-slate-800 backdrop-blur-md">
                <PlayCircle className="size-10" />
              </span>
            </span>
          </div>
        )}
        <div className="rounded-3xl bg-white/64 p-5 shadow-soft">
          <h3 className="text-lg font-semibold text-ink">{output?.title || "视频生成预览"}</h3>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {output?.text || "生成后会显示首帧、播放入口、镜头描述和保存操作。视频工作台默认强调画幅与节奏。"}
          </p>
          <ResultActionsV2 output={output} onCopyResult={onCopyResult} onDownloadResult={onDownloadResult} onSaveProject={onSaveProject} saveMessage={saveMessage} />
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: Math.min(quantity, 4) }).map((_, index) => (
        <div key={index} className="group">
          <div className={`h-[270px] rounded-xl shadow-soft ${scenes[index % scenes.length] || "art-castle"}`} />
          <div className="mt-4 flex items-center gap-5 px-3 text-slate-500">
            <button title="下载" className="transition hover:text-violet-600">
              <Download className="size-5" />
            </button>
            <button title="收藏" className="transition hover:text-violet-600">
              <Heart className="size-5" />
            </button>
            <button title="更多" className="transition hover:text-violet-600">
              <MoreHorizontal className="size-5" />
            </button>
          </div>
          {index === 0 && output ? (
            <ResultActionsV2 compact output={output} onCopyResult={onCopyResult} onDownloadResult={onDownloadResult} onSaveProject={onSaveProject} saveMessage={saveMessage} />
          ) : null}
        </div>
      ))}
    </div>
  );
}

function ControlDock({
  models,
  modelId,
  onModelChange,
  ratio,
  ratioOptions,
  onRatioChange,
  quantity,
  onQuantityChange,
  quality,
  onQualityChange,
  cost,
  unit,
  isGenerating,
  insufficientCredits,
  onGenerate,
  onSimulateFailure,
}: {
  models: CreatorModel[];
  modelId: string;
  onModelChange: (id: string) => void;
  ratio: string;
  ratioOptions: string[];
  onRatioChange: (ratio: string) => void;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  quality: "标准" | "高清";
  onQualityChange: (quality: "标准" | "高清") => void;
  cost: number;
  unit: string;
  isGenerating: boolean;
  insufficientCredits: boolean;
  onGenerate: () => void;
  onSimulateFailure: () => void;
}) {
  const selectedModel = getModelById(modelId);
  const info = cleanModelNames[selectedModel.id] || { name: selectedModel.name, detail: `${selectedModel.pricePerUse} credits / use` };

  return (
    <section className="rounded-[30px] border border-white/80 bg-white/80 p-5 shadow-[0_24px_80px_rgba(89,94,134,0.16)] backdrop-blur-2xl">
      <div className="grid gap-4 xl:grid-cols-[260px_150px_160px_190px_160px_110px_1fr] xl:items-end">
        <ControlGroup label="模型选择">
          <select
            value={modelId}
            onChange={(event) => onModelChange(event.target.value)}
            className="h-14 w-full rounded-2xl border border-slate-100 bg-white px-4 text-sm font-semibold text-ink outline-none"
          >
            {models.map((item) => (
              <option key={item.id} value={item.id}>
                {(cleanModelNames[item.id] || { name: item.name }).name}
              </option>
            ))}
          </select>
          <p className="mt-2 line-clamp-1 text-xs font-semibold text-slate-400">{info.detail}</p>
        </ControlGroup>

        <ControlGroup label="画面比例">
          <Segmented value={ratio} options={ratioOptions} onChange={onRatioChange} />
        </ControlGroup>

        <ControlGroup label="生成数量">
          <Stepper value={quantity} unit={unit} onChange={onQuantityChange} />
        </ControlGroup>

        <ControlGroup label="质量">
          <Segmented value={quality} options={["标准", "高清"]} onChange={(value) => onQualityChange(value as "标准" | "高清")} />
        </ControlGroup>

        <ControlGroup label="风格参考">
          <button className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-slate-100 bg-white text-sm font-semibold text-slate-600">
            <span className="size-9 rounded-xl art-castle" />
            <Plus className="size-5" />
          </button>
        </ControlGroup>

        <ControlGroup label="高级设置">
          <button className="grid h-14 w-full place-items-center rounded-2xl border border-slate-100 bg-white text-slate-600">
            <Settings2 className="size-5" />
          </button>
        </ControlGroup>

        <div className="flex flex-col items-stretch gap-2 xl:items-end">
          <button
            type="button"
            onClick={onGenerate}
            disabled={isGenerating || insufficientCredits}
            className="inline-flex h-16 min-w-44 items-center justify-center gap-2 rounded-[22px] bg-gradient-to-r from-violet-600 to-fuchsia-400 px-8 text-lg font-semibold text-white shadow-studio disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isGenerating ? <Loader2 className="size-5 animate-spin" /> : <Wand2 className="size-5" />}
            生成
          </button>
          <div className="flex items-center justify-center gap-3 text-xs font-semibold text-slate-400 xl:justify-end">
            <span>消耗 {cost} 次</span>
            <button type="button" onClick={onSimulateFailure} className="text-slate-400 underline-offset-4 hover:underline">
              模拟失败
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function ControlGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-3 block text-sm font-semibold text-slate-500">{label}</span>
      {children}
    </label>
  );
}

function Segmented({ value, options, onChange }: { value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <div className="grid h-14 grid-cols-2 rounded-2xl border border-slate-100 bg-white p-1 text-sm font-semibold text-slate-600">
      {options.slice(0, 2).map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={`rounded-xl px-3 ${value === option ? "bg-violet-100 text-violet-600" : "hover:bg-slate-50"}`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

function Stepper({ value, unit, onChange }: { value: number; unit: string; onChange: (value: number) => void }) {
  return (
    <div className="flex h-14 items-center justify-between rounded-2xl border border-slate-100 bg-white px-3">
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} className="grid size-8 place-items-center rounded-xl bg-slate-50">
        -
      </button>
      <span className="text-sm font-semibold text-ink">
        {value}
        {unit}
      </span>
      <button type="button" onClick={() => onChange(Math.min(4, value + 1))} className="grid size-8 place-items-center rounded-xl bg-violet-100 text-violet-600">
        +
      </button>
    </div>
  );
}

function TemplateForm({
  fields,
  values,
  onChange,
}: {
  fields: TemplateField[];
  values: TemplateInputValues;
  onChange: (values: TemplateInputValues) => void;
}) {
  function updateValue(name: string, value: string) {
    onChange({ ...values, [name]: value });
  }

  return (
    <div className="mb-3 grid max-h-32 gap-2 overflow-y-auto pr-1 [scrollbar-width:none] md:grid-cols-3 [&::-webkit-scrollbar]:hidden">
      {fields.map((field) => (
        <label key={field.name} className={field.type === "textarea" ? "md:col-span-2" : ""}>
          <span className="text-xs font-semibold text-slate-500">
            {field.label}
            {field.required ? <span className="ml-1 text-rose-500">*</span> : null}
          </span>
          {field.type === "select" ? (
            <select
              value={values[field.name] || field.defaultValue || ""}
              onChange={(event) => updateValue(field.name, event.target.value)}
              className={workspaceInputClassName}
            >
              <option value="">请选择</option>
              {field.options?.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          ) : field.type === "textarea" ? (
            <textarea
              value={values[field.name] || ""}
              onChange={(event) => updateValue(field.name, event.target.value)}
              placeholder={field.placeholder}
              className={workspaceTextareaClassName}
            />
          ) : (
            <input
              value={values[field.name] || ""}
              onChange={(event) => updateValue(field.name, event.target.value)}
              placeholder={field.placeholder}
              className={workspaceInputClassName}
            />
          )}
        </label>
      ))}
    </div>
  );
}

function ResultActions({
  textOnly = false,
  compact = false,
  onSaveProject,
  saveMessage,
}: {
  textOnly?: boolean;
  compact?: boolean;
  onSaveProject: () => void;
  saveMessage: string;
}) {
  return (
    <div className={compact ? "mt-3" : "mt-5"}>
      <div className="flex flex-wrap gap-3 text-sm font-semibold text-slate-500">
        <button className="inline-flex items-center gap-2 rounded-full bg-white/82 px-4 py-2">
          {textOnly ? <Copy className="size-4" /> : <Download className="size-4" />}
          {textOnly ? "复制" : "下载"}
        </button>
        <button className="inline-flex items-center gap-2 rounded-full bg-white/82 px-4 py-2">
          <Heart className="size-4" />
          收藏
        </button>
        <button onClick={onSaveProject} className="inline-flex items-center gap-2 rounded-full bg-violet-600 px-4 py-2 text-white">
          <Sparkles className="size-4" />
          保存项目
        </button>
      </div>
      {saveMessage ? <p className="mt-3 text-sm font-semibold text-slate-500">{saveMessage}</p> : null}
    </div>
  );
}

function ResultActionsV2({
  textOnly = false,
  compact = false,
  output,
  onCopyResult,
  onDownloadResult,
  onSaveProject,
  saveMessage,
}: {
  textOnly?: boolean;
  compact?: boolean;
  output: GeneratedOutput | null;
  onCopyResult: (output?: GeneratedOutput | null) => void;
  onDownloadResult: (output?: GeneratedOutput | null) => void;
  onSaveProject: (output?: GeneratedOutput | null) => void;
  saveMessage: string;
}) {
  return (
    <div className={compact ? "mt-3" : "mt-5"}>
      <div className="flex flex-wrap gap-3 text-sm font-semibold text-slate-500">
        <button type="button" onClick={() => (textOnly ? onCopyResult(output) : onDownloadResult(output))} className="inline-flex items-center gap-2 rounded-full bg-white/82 px-4 py-2">
          {textOnly ? <Copy className="size-4" /> : <Download className="size-4" />}
          {textOnly ? "复制" : "下载"}
        </button>
        <button type="button" className="inline-flex items-center gap-2 rounded-full bg-white/82 px-4 py-2">
          <Heart className="size-4" />
          收藏
        </button>
        <button type="button" onClick={() => onSaveProject(output)} className="inline-flex items-center gap-2 rounded-full bg-violet-600 px-4 py-2 text-white">
          <Sparkles className="size-4" />
          保存项目
        </button>
        {output?.projectId ? (
          <Link href={`/projects/${output.projectId}`} className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-white">
            查看项目
          </Link>
        ) : null}
      </div>
      {saveMessage ? <p className="mt-3 text-sm font-semibold text-slate-500">{saveMessage}</p> : null}
    </div>
  );
}

function safeFilename(value: string) {
  return value.trim().replace(/[\\/:*?"<>|]/g, "-") || "ai-result";
}

function createMessageId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatTime(value: Date | string = new Date()) {
  return new Date(value).toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function createIntroMessage(mode: CreatorType): ChatMessage {
  return {
    id: `intro-${mode}`,
    role: "assistant",
    mode,
    title: `${modeMeta[mode].label} 已就绪`,
    text: "把需求发在下方，我会在这里连续展示你的输入、生成进度和最终结果。",
    time: "准备就绪",
    status: "idle",
  };
}

function taskToMessages(task: TaskHistoryItem): ChatMessage[] {
  const prompt = task.prompt || "未记录提示词";
  const output: GeneratedOutput = {
    type: task.outputType,
    text: task.outputText || task.errorMessage || "生成结果已保存。",
    title: `${task.modelName} 生成结果`,
    taskId: task.id,
    url: task.outputUrl,
    urls: task.outputUrls,
    quantity: task.quantity,
    projectId: task.projectId || undefined,
  };
  const status = task.status === "FAILED" ? "error" : "done";

  return [
    {
      id: `${task.id}-user`,
      role: "user",
      mode: task.type,
      text: prompt,
      time: formatTime(task.createdAt),
      status: "done",
    },
    {
      id: `${task.id}-assistant`,
      role: "assistant",
      mode: task.type,
      title: status === "error" ? "生成失败" : output.title,
      text: output.text,
      time: formatTime(task.createdAt),
      modelName: task.modelName,
      status,
      output: status === "done" ? output : undefined,
    },
  ];
}
