import type { GenerateInput, GenerateResult, ModelProvider } from "@/lib/model-gateway/types";
import { arkRequest, getConfiguredModel } from "@/lib/model-gateway/providers/volcengine/ark-client";

const templateInstructions: Record<string, string> = {
  "tpl-xhs-title": "生成小红书爆款标题。输出 8 个标题，每个标题包含情绪钩子、核心利益点和适度 emoji 建议，但不要夸大承诺。",
  "tpl-xhs-note": "生成小红书种草文案。输出标题、正文、分段结构、互动引导和标签建议，语气真实自然，避免硬广腔。",
  "tpl-ad-copy": "生成广告投流文案。输出 5 组 A/B 文案，每组包含痛点开场、卖点、行动号召和适合投放的短标题。",
  "tpl-douyin-script": "生成抖音短视频脚本。输出镜头脚本、口播、字幕建议、节奏点和结尾转化动作。",
  "tpl-product-selling-points": "提炼商品卖点。输出主图卖点、详情页模块、目标人群利益点、风险规避表达和转化话术。",
};

const modelInstructions: Record<string, string> = {
  "text-xhs-title": templateInstructions["tpl-xhs-title"],
  "text-xhs-note": templateInstructions["tpl-xhs-note"],
  "text-ad-copy": templateInstructions["tpl-ad-copy"],
  "text-douyin-script": templateInstructions["tpl-douyin-script"],
  "text-product-selling-points": templateInstructions["tpl-product-selling-points"],
};

type ArkChatResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

export class VolcengineTextProvider implements ModelProvider {
  async generate(input: GenerateInput): Promise<GenerateResult> {
    if (input.model.type !== "TEXT") {
      return failed(input, "VolcengineTextProvider 只支持 TEXT 模型。");
    }

    try {
      const data = await arkRequest<ArkChatResponse>("/chat/completions", {
        method: "POST",
        body: JSON.stringify({
          model: getConfiguredModel("VOLCENGINE_TEXT_MODEL", "doubao-seed-1-6-flash-250615"),
          messages: buildMessages(input),
          temperature: 0.7,
        }),
      });
      const outputText = data.choices?.[0]?.message?.content?.trim();

      if (!outputText) {
        return failed(input, "火山方舟文字模型返回为空。");
      }

      return {
        taskId: input.taskId,
        status: "completed",
        outputType: "text",
        outputText,
        output: {
          title: `${input.model.name} 生成结果`,
          body: outputText,
          provider: input.model.provider,
          templateId: input.templateId,
        },
        provider: input.model.provider,
        modelId: input.model.id,
      };
    } catch (error) {
      return failed(input, error instanceof Error ? error.message : "火山方舟文字模型调用失败。");
    }
  }
}

function buildMessages(input: GenerateInput) {
  const instruction =
    (input.templateId ? templateInstructions[input.templateId] : undefined) ||
    modelInstructions[input.model.id] ||
    "生成适合创作者平台使用的中文商业文案，输出结构清晰、可直接复制使用。";
  const quantity = Number(input.params?.quantity || 1);
  const quality = String(input.params?.quality || "标准");

  return [
    {
      role: "system",
      content: [
        "你是面向创作者、商家和运营人员的中文内容创作助手。",
        "输出必须实用、具体、可复制，不要解释你是 AI。",
        "不要编造违法、医疗疗效、金融收益等不可验证承诺。",
        "如果信息不足，基于用户输入做合理假设，并在结果末尾给出可补充字段。",
      ].join("\n"),
    },
    {
      role: "user",
      content: [
        `任务类型：${instruction}`,
        `生成版本数量：${quantity}`,
        `质量要求：${quality}`,
        "用户输入：",
        input.prompt?.trim() || "请根据常见商业创作场景生成一组可用文案。",
      ].join("\n"),
    },
  ];
}

function failed(input: GenerateInput, errorMessage: string): GenerateResult {
  return {
    taskId: input.taskId,
    status: "failed",
    errorMessage,
    provider: input.model.provider,
    modelId: input.model.id,
  };
}
