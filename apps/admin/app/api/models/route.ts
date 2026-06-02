import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type ModelPayload = {
  id?: string;
  name?: string;
  type?: string;
  provider?: string;
  providerModelId?: string | null;
  vendor?: string | null;
  speed?: string | null;
  quality?: string | null;
  description?: string | null;
  pricePerUse?: number;
  costPerUseCents?: number;
  minMarginPercent?: number;
  pricingNotes?: string | null;
  inputTypes?: string[];
  outputType?: string;
  capabilities?: Record<string, unknown>;
  tags?: string[];
  status?: string;
  isHot?: boolean;
  isRecommended?: boolean;
};

const allowedTypes = new Set(["TEXT", "IMAGE", "VIDEO", "VOICE"]);
const allowedStatuses = new Set(["ACTIVE", "COMING_SOON", "DISABLED"]);

function cleanList(value: unknown) {
  return Array.isArray(value)
    ? value.map((item) => String(item).trim()).filter(Boolean)
    : [];
}

function cleanNumberList(value: unknown) {
  return Array.isArray(value)
    ? value.map((item) => Number(item)).filter((item) => Number.isFinite(item) && item > 0)
    : [];
}

function cleanBooleanMap(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value).filter(([, item]) => typeof item === "boolean"),
  );
}

function defaultMaxQuantity(type?: string) {
  return type === "IMAGE" || type === "TEXT" ? 4 : 1;
}

function cleanCapabilities(value: unknown, type?: string) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { maxQuantity: defaultMaxQuantity(type) };
  }

  const source = value as Record<string, unknown>;
  const outputSizes = source.outputSizes && typeof source.outputSizes === "object" && !Array.isArray(source.outputSizes)
    ? Object.fromEntries(Object.entries(source.outputSizes).map(([key, item]) => [key, String(item)]).filter(([, item]) => item))
    : {};

  return {
    enabledControls: cleanBooleanMap(source.enabledControls),
    aspectRatios: cleanList(source.aspectRatios),
    qualityOptions: cleanList(source.qualityOptions),
    lengthOptions: cleanList(source.lengthOptions),
    speedRatios: cleanList(source.speedRatios),
    durationOptions: cleanNumberList(source.durationOptions),
    supportsReferenceImage: Boolean(source.supportsReferenceImage),
    supportsReferenceVideo: Boolean(source.supportsReferenceVideo),
    acceptedAssetTypes: cleanList(source.acceptedAssetTypes).filter((item) => item === "IMAGE" || item === "VIDEO"),
    maxReferenceAssets: Math.max(0, Math.min(Number(source.maxReferenceAssets) || 0, 12)),
    maxQuantity: Math.max(1, Math.min(Number(source.maxQuantity) || defaultMaxQuantity(type), 12)),
    outputSizes,
  };
}

function validatePayload(body: ModelPayload, isCreate: boolean) {
  const id = body.id?.trim();
  const name = body.name?.trim();
  const type = body.type?.trim();
  const provider = body.provider?.trim();
  const outputType = body.outputType?.trim();
  const status = body.status?.trim() || "ACTIVE";
  const pricePerUse = Number(body.pricePerUse);
  const costPerUseCents = Number(body.costPerUseCents ?? 0);
  const minMarginPercent = Number(body.minMarginPercent ?? 35);

  if (isCreate && !id) {
    return { error: "MODEL_ID_REQUIRED" };
  }

  if (!name) {
    return { error: "MODEL_NAME_REQUIRED" };
  }

  if (!type || !allowedTypes.has(type)) {
    return { error: "MODEL_TYPE_INVALID" };
  }

  if (!provider) {
    return { error: "MODEL_PROVIDER_REQUIRED" };
  }

  if (!outputType) {
    return { error: "MODEL_OUTPUT_TYPE_REQUIRED" };
  }

  if (!allowedStatuses.has(status)) {
    return { error: "MODEL_STATUS_INVALID" };
  }

  if (!Number.isFinite(pricePerUse) || pricePerUse < 0) {
    return { error: "MODEL_PRICE_INVALID" };
  }

  if (!Number.isFinite(costPerUseCents) || costPerUseCents < 0) {
    return { error: "MODEL_COST_INVALID" };
  }

  if (!Number.isFinite(minMarginPercent) || minMarginPercent < 0 || minMarginPercent > 90) {
    return { error: "MODEL_MARGIN_INVALID" };
  }

  return {
    data: {
      id,
      name,
      type,
      provider,
      providerModelId: body.providerModelId?.trim() || null,
      vendor: body.vendor?.trim() || null,
      speed: body.speed?.trim() || null,
      quality: body.quality?.trim() || null,
      description: body.description?.trim() || null,
      pricePerUse: Math.round(pricePerUse),
      costPerUseCents: Math.round(costPerUseCents),
      minMarginPercent: Math.round(minMarginPercent),
      pricingNotes: body.pricingNotes?.trim() || null,
      inputTypes: cleanList(body.inputTypes),
      outputType,
      capabilities: cleanCapabilities(body.capabilities, type),
      tags: cleanList(body.tags),
      status,
      isHot: Boolean(body.isHot),
      isRecommended: Boolean(body.isRecommended),
    },
  };
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as ModelPayload;
  const parsed = validatePayload(body, true);

  if ("error" in parsed) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
  }

  try {
    const model = await prisma.model.create({
      data: {
        ...parsed.data,
        id: parsed.data.id!,
      },
    });

    return NextResponse.json({ ok: true, model });
  } catch (error) {
    const message = error instanceof Error ? error.message : "MODEL_CREATE_FAILED";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
