export type GatewayModelType = "IMAGE" | "VIDEO" | "VOICE" | "TEXT";

export type GatewayOutputType = "image" | "video" | "audio" | "text";

export type GatewayModel = {
  id: string;
  name: string;
  type: string;
  provider: string;
  outputType: string;
  pricePerUse: number;
};

export type GenerateInput = {
  userId: string;
  taskId: string;
  model: GatewayModel;
  templateId?: string | null;
  prompt?: string;
  files?: string[];
  params?: Record<string, unknown>;
};

export type GenerateResult = {
  taskId: string;
  status: "pending" | "processing" | "completed" | "failed";
  outputType?: GatewayOutputType;
  outputUrl?: string;
  outputText?: string;
  output?: Record<string, unknown>;
  errorMessage?: string;
  provider: string;
  modelId: string;
};

export interface ModelProvider {
  generate(input: GenerateInput): Promise<GenerateResult>;
}
