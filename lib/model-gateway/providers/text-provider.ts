import type { GenerateInput, GenerateResult, ModelProvider } from "@/lib/model-gateway/types";

const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";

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
      return this.failed(input, "OPENAI_API_KEY 未配置，OpenAI 文字模型暂不可用。");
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
          temperature: Number(input.params?.temperature || 0.7),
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
    const quantity = Number(input.params?.quantity || 1);
    const quality = String(input.params?.quality || "标准");
    const outputSchema = input.outputSchema ? `\n输出格式要求：${input.outputSchema}` : "";
    const negativePrompt = input.negativePrompt ? `\n避免：${input.negativePrompt}` : "";

    return [
      {
        role: "developer",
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
