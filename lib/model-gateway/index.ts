import { MockProvider } from "@/lib/model-gateway/providers/mock-provider";
import { OpenAITextProvider } from "@/lib/model-gateway/providers/text-provider";
import { VolcengineImageProvider } from "@/lib/model-gateway/providers/volcengine/image-provider";
import { VolcengineTextProvider } from "@/lib/model-gateway/providers/volcengine/text-provider";
import { VolcengineTtsProvider } from "@/lib/model-gateway/providers/volcengine/tts-provider";
import { VolcengineVideoProvider } from "@/lib/model-gateway/providers/volcengine/video-provider";
import type { GenerateInput, GenerateResult, ModelProvider } from "@/lib/model-gateway/types";

const providers: Record<string, ModelProvider> = {
  mock: new MockProvider(),
  "openai-text": new OpenAITextProvider(),
  "volcengine-ark-image": new VolcengineImageProvider(),
  "volcengine-ark-text": new VolcengineTextProvider(),
  "volcengine-tts": new VolcengineTtsProvider(),
  "volcengine-ark-video": new VolcengineVideoProvider(),
};

export function getProvider(providerName: string) {
  const provider = providers[providerName];

  if (!provider) {
    throw new Error(`MODEL_PROVIDER_NOT_CONFIGURED:${providerName}`);
  }

  return provider;
}

export async function generateContent(input: GenerateInput): Promise<GenerateResult> {
  const provider = getProvider(input.model.provider);

  return provider.generate(input);
}

export type {
  GenerateInput,
  GenerateResult,
  GatewayModel,
  GatewayModelType,
  GatewayOutputType,
  ModelProvider,
} from "@/lib/model-gateway/types";
