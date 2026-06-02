import type { CreatorModel, CreatorType } from "@/lib/types";

export type CapabilityControl = keyof NonNullable<NonNullable<CreatorModel["capabilities"]>["enabledControls"]>;
export type ModelCapabilities = NonNullable<CreatorModel["capabilities"]>;
export type AssetType = "IMAGE" | "VIDEO" | "AUDIO" | "TEXT" | "OTHER";

type ModelCapabilitySource = {
  type: CreatorType | string;
  inputTypes?: unknown;
  capabilities?: unknown;
};

type ReferenceAsset = {
  id: string;
  type: AssetType | string;
};

const modeDefaults: Record<CreatorType, Pick<ModelCapabilities, "aspectRatios" | "lengthOptions" | "speedRatios" | "durationOptions">> = {
  IMAGE: {
    aspectRatios: ["1:1", "3:4", "4:3", "9:16", "16:9"],
  },
  VIDEO: {
    aspectRatios: ["16:9", "9:16", "1:1"],
    durationOptions: [5],
  },
  VOICE: {
    speedRatios: ["0.9x", "1.0x", "1.1x"],
  },
  TEXT: {
    lengthOptions: ["短文", "长文", "大纲"],
  },
};

function asCreatorType(value: string): CreatorType {
  return value === "IMAGE" || value === "VIDEO" || value === "VOICE" || value === "TEXT" ? value : "TEXT";
}

function stringList(value: unknown) {
  return Array.isArray(value) ? value.map((item) => String(item).trim()).filter(Boolean) : [];
}

function numberList(value: unknown) {
  return Array.isArray(value) ? value.map(Number).filter((item) => Number.isFinite(item) && item > 0) : [];
}

function objectValue(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function outputSizeMap(value: unknown) {
  const source = objectValue(value);
  return Object.fromEntries(
    Object.entries(source)
      .map(([key, item]) => [key.trim(), String(item).trim()])
      .filter(([key, item]) => key && item),
  );
}

function controlDefaults(type: CreatorType, inputTypes: string[]) {
  return {
    aspectRatio: type === "IMAGE" || type === "VIDEO",
    length: type === "TEXT",
    speedRatio: type === "VOICE",
    duration: type === "VIDEO",
    referenceImage: inputTypes.includes("image"),
    referenceVideo: inputTypes.includes("video"),
    quantity: type === "IMAGE" || type === "TEXT",
  };
}

function cleanEnabledControls(value: unknown, type: CreatorType, inputTypes: string[]) {
  const defaults = controlDefaults(type, inputTypes);
  const source = objectValue(value);
  const clean = { ...defaults };

  for (const key of Object.keys(defaults) as CapabilityControl[]) {
    if (typeof source[key] === "boolean") {
      clean[key] = source[key] as never;
    }
  }

  return clean;
}

function defaultMaxQuantity(type: CreatorType) {
  return type === "IMAGE" || type === "TEXT" ? 4 : 1;
}

export function normalizeModelCapabilities(model: ModelCapabilitySource): ModelCapabilities & { maxQuantity: number } {
  const type = asCreatorType(String(model.type));
  const inputTypes = stringList(model.inputTypes);
  const source = objectValue(model.capabilities);
  const defaults = modeDefaults[type];
  const enabledControls = cleanEnabledControls(source.enabledControls, type, inputTypes);
  const acceptedAssetTypes = stringList(source.acceptedAssetTypes).filter(
    (item): item is "IMAGE" | "VIDEO" => item === "IMAGE" || item === "VIDEO",
  );
  const fallbackAcceptedAssetTypes: Array<"IMAGE" | "VIDEO"> = inputTypes.includes("video")
    ? ["IMAGE", "VIDEO"]
    : inputTypes.includes("image")
      ? ["IMAGE"]
      : [];
  const maxQuantity = Math.max(1, Math.min(Number(source.maxQuantity) || defaultMaxQuantity(type), 12));

  return {
    enabledControls,
    aspectRatios: stringList(source.aspectRatios).length ? stringList(source.aspectRatios) : defaults.aspectRatios || [],
    qualityOptions: stringList(source.qualityOptions) as ModelCapabilities["qualityOptions"],
    lengthOptions: stringList(source.lengthOptions).length ? stringList(source.lengthOptions) : defaults.lengthOptions || [],
    speedRatios: stringList(source.speedRatios).length ? stringList(source.speedRatios) : defaults.speedRatios || [],
    durationOptions: numberList(source.durationOptions).length ? numberList(source.durationOptions) : defaults.durationOptions || [],
    supportsReferenceImage: Boolean(source.supportsReferenceImage ?? inputTypes.includes("image")),
    supportsReferenceVideo: Boolean(source.supportsReferenceVideo ?? inputTypes.includes("video")),
    acceptedAssetTypes: acceptedAssetTypes.length ? acceptedAssetTypes : fallbackAcceptedAssetTypes,
    maxReferenceAssets: Math.max(0, Math.min(Number(source.maxReferenceAssets) || (fallbackAcceptedAssetTypes.length ? 4 : 0), 12)),
    maxQuantity,
    outputSizes: outputSizeMap(source.outputSizes),
  };
}

export function isCapabilityEnabled(capabilities: ModelCapabilities, control: CapabilityControl) {
  return capabilities.enabledControls?.[control] !== false;
}

export function resolveGenerationQuantity(model: ModelCapabilitySource, requestedQuantity: unknown) {
  const capabilities = normalizeModelCapabilities(model);

  if (!isCapabilityEnabled(capabilities, "quantity")) {
    return 1;
  }

  const quantity = Number(requestedQuantity || 1);
  if (!Number.isFinite(quantity)) return 1;

  return Math.max(1, Math.min(Math.floor(quantity), capabilities.maxQuantity || 1));
}

export function allowedReferenceAssetTypes(capabilities: ModelCapabilities) {
  return (capabilities.acceptedAssetTypes || []).filter((type) => {
    if (type === "IMAGE") return isCapabilityEnabled(capabilities, "referenceImage");
    if (type === "VIDEO") return isCapabilityEnabled(capabilities, "referenceVideo");
    return false;
  });
}

export function filterReferenceAssets<T extends ReferenceAsset>(assets: T[], model: ModelCapabilitySource) {
  const capabilities = normalizeModelCapabilities(model);
  const allowedTypes = allowedReferenceAssetTypes(capabilities);
  const maxAssets = capabilities.maxReferenceAssets ?? 0;

  if (!allowedTypes.length || maxAssets <= 0) {
    return [];
  }

  return assets.filter((asset) => allowedTypes.includes(asset.type as "IMAGE" | "VIDEO")).slice(0, maxAssets);
}

export function normalizeGenerationParams(model: ModelCapabilitySource, params: Record<string, unknown> = {}) {
  const type = asCreatorType(String(model.type));
  const capabilities = normalizeModelCapabilities(model);
  const next: Record<string, unknown> = { ...params };

  if (type === "IMAGE" || type === "VIDEO") {
    if (!isCapabilityEnabled(capabilities, "aspectRatio")) {
      delete next.ratio;
      delete next.aspectRatio;
    } else {
      const options = capabilities.aspectRatios || [];
      const requested = typeof next.ratio === "string" ? next.ratio : typeof next.aspectRatio === "string" ? next.aspectRatio : "";
      next.ratio = options.includes(requested) ? requested : options[0];
    }
  }

  if (type === "VIDEO") {
    if (!isCapabilityEnabled(capabilities, "duration")) {
      delete next.duration;
    } else {
      const options = capabilities.durationOptions || [];
      const requested = Number(next.duration);
      next.duration = options.includes(requested) ? requested : options[0];
    }
  }

  if (type === "VOICE") {
    if (!isCapabilityEnabled(capabilities, "speedRatio")) {
      delete next.speedRatio;
    } else {
      const options = capabilities.speedRatios || [];
      const requested = typeof next.speedRatio === "string" ? next.speedRatio : `${Number(next.speedRatio || 1).toFixed(1)}x`;
      const value = options.includes(requested) ? requested : options[0];
      next.speedRatio = value ? Number(value.replace("x", "")) : 1;
    }
  }

  if (type === "TEXT") {
    if (!isCapabilityEnabled(capabilities, "length")) {
      delete next.length;
    } else {
      const options = capabilities.lengthOptions || [];
      const requested = typeof next.length === "string" ? next.length : "";
      next.length = options.includes(requested) ? requested : options[0];
    }
  }

  next.quantity = resolveGenerationQuantity(model, next.quantity);

  return next;
}
