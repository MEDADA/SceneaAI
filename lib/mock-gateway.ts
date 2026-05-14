import type { CreatorModel, CreatorTemplate, GenerationResult } from "@/lib/types";

export function generateMockResult({
  model,
  template,
  prompt,
  quantity,
}: {
  model: CreatorModel;
  template?: CreatorTemplate;
  prompt: string;
  quantity: number;
}): GenerationResult {
  const templateName = template?.name ?? "自由创作";
  const normalizedPrompt = prompt.trim() || "未填写具体内容，系统使用模板默认方向生成";
  const bodyByType = {
    IMAGE: `已生成 ${quantity} 张 ${templateName} 方向图片方案：主体清晰、留出标题空间，并保留可继续高清修复的构图。输入摘要：${normalizedPrompt}`,
    VIDEO: `已生成 ${templateName} 视频方案：包含开场镜头、产品/人物动作、转场建议和结尾 CTA。输入摘要：${normalizedPrompt}`,
    VOICE: `已生成 ${templateName} 配音音频：节奏自然，适合短视频口播和活动宣传。输入摘要：${normalizedPrompt}`,
    TEXT: `已生成 ${templateName} 文案：\n1. 先用痛点建立代入感\n2. 再突出具体卖点\n3. 最后给出明确行动理由\n\n输入摘要：${normalizedPrompt}`,
  };

  return {
    id: `task-${Date.now()}`,
    type: model.type,
    title: `${model.name} mock 结果`,
    body: bodyByType[model.type],
    creditsCost: model.pricePerUse * quantity,
  };
}
