import type { GenerateInput, GenerateResult, ModelProvider } from "@/lib/model-gateway/types";
import { arkRequest, getConfiguredModel } from "@/lib/model-gateway/providers/volcengine/ark-client";

const providerModelById: Record<string, string> = {
  "volcengine-doubao-seed-1-6-flash": "doubao-seed-1-6-flash-250615",
  "volcengine-doubao-seed-1-6": "doubao-seed-1-6-250615",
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
          model: resolveArkModel(input),
          messages: buildMessages(input),
          temperature: Number(input.params?.temperature || 0.7),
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

function resolveArkModel(input: GenerateInput) {
  return getConfiguredModel("VOLCENGINE_TEXT_MODEL", providerModelById[input.model.id] || "doubao-seed-1-6-flash-250615");
}

function buildMessages(input: GenerateInput) {
  const quantity = Number(input.params?.quantity || 1);
  const quality = String(input.params?.quality || "标准");
  const outputSchema = input.outputSchema ? `\n输出格式要求：${input.outputSchema}` : "";
  const negativePrompt = input.negativePrompt ? `\n避免：${input.negativePrompt}` : "";

  return [
    {
      role: "system",
      content:
        input.systemPrompt ||
        [
          "你是面向创作者、商家和运营人员的中文内容创作助手。",
          "输出必须实用、具体、可复制，不要解释你是 AI。",
          "不要编造违法、医疗疗效、金融收益等不可验证承诺。",
        ].join("\n"),
    },
    {
      role: "user",
      content: [
        `生成版本数量：${quantity}`,
        `质量要求：${quality}`,
        outputSchema.trim(),
        negativePrompt.trim(),
        "用户任务：",
        input.prompt?.trim() || "请根据常见商业创作场景生成一组可用文案。",
      ]
        .filter(Boolean)
        .join("\n"),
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
