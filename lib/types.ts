export type CreatorType = "IMAGE" | "VIDEO" | "VOICE" | "TEXT";

export type ModelStatus = "ACTIVE" | "MAINTENANCE" | "COMING_SOON";

export type CreatorModel = {
  id: string;
  name: string;
  type: CreatorType;
  provider: string;
  description: string;
  pricePerUse: number;
  speed: "快" | "标准" | "精细";
  quality: "草稿" | "标准" | "高清";
  inputTypes: string[];
  outputType: "image" | "video" | "audio" | "text";
  tags: string[];
  status: ModelStatus;
  isHot?: boolean;
  isRecommended?: boolean;
};

export type TemplateField = {
  name: string;
  label: string;
  type: "text" | "textarea" | "select";
  placeholder?: string;
  options?: string[];
};

export type CreatorTemplate = {
  id: string;
  name: string;
  type: CreatorType;
  category: string;
  industry: string;
  description: string;
  recommendedModelId: string;
  optionalModelIds: string[];
  estimatedCredits: number;
  tags: string[];
  formFields: TemplateField[];
  supportsBatch?: boolean;
  supportsCommercial?: boolean;
};

export type GenerationResult = {
  id: string;
  type: CreatorType;
  title: string;
  body: string;
  creditsCost: number;
};
