import type { GenerateInput, GenerateResult, GatewayOutputType, ModelProvider } from "@/lib/model-gateway/types";

const outputTypeByModelType: Record<string, GatewayOutputType> = {
  IMAGE: "image",
  VIDEO: "video",
  VOICE: "audio",
  TEXT: "text",
};

export class MockProvider implements ModelProvider {
  async generate(input: GenerateInput): Promise<GenerateResult> {
    if (input.params?.simulateFailure) {
      return {
        taskId: input.taskId,
        status: "failed",
        errorMessage: "Mock provider simulated generation failure.",
        provider: input.model.provider,
        modelId: input.model.id,
      };
    }

    const outputType = outputTypeByModelType[input.model.type] ?? "text";
    const prompt = input.prompt?.trim() || "未填写提示词，使用默认创作方向。";
    const quantity = Math.max(1, Math.min(Number(input.params?.quantity || 1) || 1, 4));

    const outputTextByType: Record<string, string> = {
      IMAGE: `已生成图片方案：主体清晰、色彩柔和、适合继续精修。提示词：${prompt}`,
      VIDEO: `已生成视频方案：包含开场、主体动作、节奏转场和结尾 CTA。提示词：${prompt}`,
      VOICE: `已生成语音方案：节奏自然、情绪明确，适合短视频口播。提示词：${prompt}`,
      TEXT: `已生成文案方案：\n1. 用痛点开场\n2. 提炼核心卖点\n3. 给出行动理由\n\n提示词：${prompt}`,
    };

    return {
      taskId: input.taskId,
      status: "completed",
      outputType,
      outputUrl: outputType === "text" ? undefined : `mock://${outputType}/${input.taskId}`,
      outputUrls: outputType === "image" ? Array.from({ length: quantity }, (_, index) => `mock://${outputType}/${input.taskId}/${index + 1}`) : undefined,
      outputText: outputTextByType[input.model.type] ?? outputTextByType.TEXT,
      output: {
        title: `${input.model.name} 生成结果`,
        body: outputTextByType[input.model.type] ?? outputTextByType.TEXT,
        provider: "mock",
      },
      provider: input.model.provider,
      modelId: input.model.id,
    };
  }
}
