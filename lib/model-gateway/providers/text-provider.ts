import type { GenerateInput, GenerateResult, ModelProvider } from "@/lib/model-gateway/types";

const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";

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

type OpenAIResponse = {
  output_text?: string;
  error?: {
    message?: string;
  };
  output?: Array<{
    content?: Array<{
      text?: string;
      type?: string;
    }>;
  }>;
};

export class OpenAITextProvider implements ModelProvider {
  async generate(input: GenerateInput): Promise<GenerateResult> {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return this.failed(input, "OPENAI_API_KEY 未配置，真实文字模型无法调用。");
    }

    if (input.model.type !== "TEXT") {
      return this.failed(input, "OpenAITextProvider 只支持 TEXT 模型。");
    }

    try {
      const response = await fetch(OPENAI_RESPONSES_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.OPENAI_TEXT_MODEL || "gpt-5.5",
          input: this.buildPrompt(input),
          temperature: 0.7,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as OpenAIResponse;

      if (!response.ok) {
        return this.failed(input, data.error?.message || `OpenAI 请求失败：${response.status}`);
      }

      const outputText = extractOutputText(data);

      if (!outputText) {
        return this.failed(input, "OpenAI 返回为空，未生成可保存的文字结果。");
      }

      return {
        taskId: input.taskId,
        status: "completed",
        outputType: "text",
        outputText,
        output: {
          title: `${input.model.name} 生成结果`,
          body: outputText,
          provider: "openai-text",
          templateId: input.templateId,
        },
        provider: input.model.provider,
        modelId: input.model.id,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "未知文字模型调用错误。";
      return this.failed(input, message);
    }
  }

  private buildPrompt(input: GenerateInput) {
    const instruction =
      (input.templateId ? templateInstructions[input.templateId] : undefined) ||
      modelInstructions[input.model.id] ||
      "生成适合创作者平台使用的中文商业文案，输出结构清晰、可直接复制使用。";
    const quantity = Number(input.params?.quantity || 1);
    const quality = String(input.params?.quality || "标准");

    return [
      {
        role: "developer",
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

  private failed(input: GenerateInput, errorMessage: string): GenerateResult {
    return {
      taskId: input.taskId,
      status: "failed",
      errorMessage,
      provider: input.model.provider,
      modelId: input.model.id,
    };
  }
}

function extractOutputText(data: OpenAIResponse) {
  if (data.output_text?.trim()) {
    return data.output_text.trim();
  }

  const content = data.output
    ?.flatMap((item) => item.content || [])
    .map((item) => item.text)
    .filter(Boolean)
    .join("\n\n");

  return content?.trim();
}
