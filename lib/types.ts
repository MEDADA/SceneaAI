export type CreatorType = "IMAGE" | "VIDEO" | "VOICE" | "TEXT";

export type TemplateType = "image" | "video" | "voice" | "text";

export type ModelStatus = "ACTIVE" | "MAINTENANCE" | "COMING_SOON" | "DISABLED";

export type ModelQuality = "草稿" | "标准" | "高清" | "专业";

export type CreatorModel = {
  id: string;
  name: string;
  type: CreatorType;
  provider: string;
  providerModelId?: string;
  vendor: string;
  description: string;
  pricePerUse: number;
  costPerUseCents?: number;
  minMarginPercent?: number;
  pricingNotes?: string;
  speed: "快" | "标准" | "精细";
  quality: ModelQuality;
  inputTypes: string[];
  outputType: "image" | "video" | "audio" | "text";
  tags: string[];
  status: ModelStatus;
  isHot?: boolean;
  isRecommended?: boolean;
  capabilities?: {
    enabledControls?: {
      aspectRatio?: boolean;
      length?: boolean;
      speedRatio?: boolean;
      duration?: boolean;
      referenceImage?: boolean;
      referenceVideo?: boolean;
      quantity?: boolean;
    };
    aspectRatios?: string[];
    qualityOptions?: ModelQuality[];
    lengthOptions?: string[];
    speedRatios?: string[];
    durationOptions?: number[];
    supportsReferenceImage?: boolean;
    supportsReferenceVideo?: boolean;
    acceptedAssetTypes?: Array<"IMAGE" | "VIDEO">;
    maxReferenceAssets?: number;
    maxQuantity?: number;
    outputSizes?: Record<string, string>;
  };
};

export type TemplateField = {
  name: string;
  label: string;
  type: "text" | "textarea" | "select";
  required?: boolean;
  placeholder?: string;
  helpText?: string;
  defaultValue?: string;
  options?: string[];
};

export type TemplateExample = {
  title: string;
  input: Record<string, string>;
  output: string;
};

export type CreatorTemplate = {
  id: string;
  name: string;
  slug: string;
  type: CreatorType;
  templateType: TemplateType;
  category: string;
  description: string;
  goal: string;
  suitableScenes: string[];
  inputSchema: TemplateField[];
  systemPrompt: string;
  promptTemplate: string;
  negativePrompt?: string;
  recommendedModelId: string;
  availableModelIds: string[];
  recommendedModelIds: string[];
  defaultModelId: string;
  defaultParams: Record<string, unknown>;
  outputSchema: string;
  estimatedCredits: number;
  examples: TemplateExample[];
  status: "ACTIVE" | "DRAFT" | "ARCHIVED";
  tags: string[];
};

export type GenerationResult = {
  id: string;
  type: CreatorType;
  title: string;
  body: string;
  creditsCost: number;
};
