import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { arkRequest, getConfiguredModel } from "@/lib/model-gateway/providers/volcengine/ark-client";
import type { GenerateInput, GenerateResult, ModelProvider } from "@/lib/model-gateway/types";
import { normalizeModelCapabilities } from "@/lib/model-capabilities";

type ArkImageItem = {
  url?: string;
  b64_json?: string;
  b64?: string;
  base64?: string;
  image_base64?: string;
};

type ArkImageResponse = {
  data?: ArkImageItem[];
  images?: ArkImageItem[];
};

const providerModelById: Record<string, string> = {
  "image-fast": "doubao-seedream-4-0-250828",
  "image-pro": "doubao-seedream-4-5-251128",
  "image-seedream-5-lite": "doubao-seedream-5-0-lite-260128",
  "image-seedream-3": "doubao-seedream-3-0-t2i-250415",
  "image-seededit-3": "doubao-seededit-3-0-i2i-250628",
};

export class VolcengineImageProvider implements ModelProvider {
  async generate(input: GenerateInput): Promise<GenerateResult> {
    if (input.model.type !== "IMAGE") {
      return failed(input, "VolcengineImageProvider only supports IMAGE models.");
    }

    try {
      const model = resolveArkModel(input);
      const referencePayload = await buildReferenceImagePayload(input);
      const quantity = resolveQuantity(input.params?.quantity);
      const prompt = buildPrompt(input);
      const size = resolveImageSize(input.params?.ratio, input);
      const items = await Promise.all(
        Array.from({ length: quantity }, (_, index) =>
          requestSingleImage({
            input,
            model,
            prompt,
            size,
            referencePayload,
            index,
          }),
        ),
      );
      const outputUrls = await Promise.all(
        items.map((item, index) => persistImageItem(input, item, index)),
      );
      const outputUrl = outputUrls[0] || "";

      if (outputUrls.length !== quantity || outputUrls.some((url) => !url)) {
        return failed(input, `Volcengine image model returned ${outputUrls.filter(Boolean).length}/${quantity} images.`);
      }

      return {
        taskId: input.taskId,
        status: "completed",
        outputType: "image",
        outputUrl,
        outputUrls,
        outputText: input.prompt ? `Image generated ${outputUrls.length} image(s) from: ${input.prompt}` : `Image generated ${outputUrls.length} image(s).`,
        output: {
          provider: input.model.provider,
          model,
          outputUrls,
        },
        provider: input.model.provider,
        modelId: input.model.id,
      };
    } catch (error) {
      return failed(input, error instanceof Error ? error.message : "Volcengine image generation failed.");
    }
  }
}

async function requestSingleImage({
  input,
  model,
  prompt,
  size,
  referencePayload,
  index,
}: {
  input: GenerateInput;
  model: string;
  prompt: string;
  size: string;
  referencePayload: Record<string, unknown>;
  index: number;
}) {
  const response = await arkRequest<ArkImageResponse>("/images/generations", {
    method: "POST",
    body: JSON.stringify({
      model,
      prompt,
      size,
      response_format: "b64_json",
      ...referencePayload,
    }),
  });
  const items = response.data?.length ? response.data : response.images || [];
  const item = items[0];
  if (!item?.b64_json && !item?.b64 && !item?.base64 && !item?.image_base64 && !item?.url) {
    throw new Error(`Volcengine image request ${index + 1} did not return an image.`);
  }

  return item;
}

async function persistImageItem(input: GenerateInput, item: ArkImageItem, index: number) {
  const base64Image = item.b64_json || item.b64 || item.base64 || item.image_base64;
  return base64Image
    ? persistBase64Image(input, base64Image, index)
    : item.url
      ? persistRemoteImage(input, item.url, index)
      : "";
}

function resolveQuantity(value: unknown) {
  const quantity = Number(value || 1);
  if (!Number.isFinite(quantity)) return 1;
  return Math.max(1, Math.min(Math.floor(quantity), 4));
}

function resolveArkModel(input: GenerateInput) {
  return getConfiguredModel(
    imageModelEnvName(input.model.id),
    input.model.providerModelId || providerModelById[input.model.id] || providerModelById["image-fast"],
  );
}

function imageModelEnvName(modelId: string) {
  if (modelId === "image-pro") return "VOLCENGINE_IMAGE_PRO_MODEL";
  if (modelId === "image-seedream-5-lite") return "VOLCENGINE_IMAGE_SEEDREAM_5_LITE_MODEL";
  if (modelId === "image-seedream-3") return "VOLCENGINE_IMAGE_SEEDREAM_3_MODEL";
  if (modelId === "image-seededit-3") return "VOLCENGINE_IMAGE_SEEDEDIT_3_MODEL";
  return "VOLCENGINE_IMAGE_FAST_MODEL";
}

function buildPrompt(input: GenerateInput) {
  const parts = [input.prompt?.trim(), input.negativePrompt ? `Avoid: ${input.negativePrompt}` : ""].filter(Boolean);
  return parts.join("\n");
}

function resolveImageSize(ratio: unknown, input: GenerateInput) {
  const capabilities = normalizeModelCapabilities({
    type: input.model.type,
    inputTypes: input.model.inputTypes,
    capabilities: input.model.capabilities,
  });
  const outputSizes = capabilities.outputSizes || {};
  const requestedRatio = typeof ratio === "string" ? ratio : "";

  if (requestedRatio && outputSizes[requestedRatio]) {
    return outputSizes[requestedRatio];
  }

  if (input.model.id === "image-pro" || input.model.id === "image-seedream-5-lite") {
    if (ratio === "9:16") return "1440x2560";
    if (ratio === "16:9") return "2560x1440";
    if (ratio === "4:3") return "2304x1728";
    if (ratio === "3:4") return "1728x2304";
    return "2048x2048";
  }

  if (ratio === "9:16") return "1024x1792";
  if (ratio === "16:9") return "1792x1024";
  if (ratio === "4:3") return "1536x1152";
  if (ratio === "3:4") return "1152x1536";
  return "1024x1024";
}

async function buildReferenceImagePayload(input: GenerateInput) {
  const images = (
    await Promise.all((input.files || []).map(toReferenceImage))
  ).filter(Boolean);

  if (!images.length) return {};

  return {
    image: images.length === 1 ? images[0] : images,
  };
}

async function toReferenceImage(file: string) {
  if (/^https?:\/\//i.test(file) || /^data:image\//i.test(file)) {
    return file;
  }

  if (file.startsWith("/uploads/")) {
    const publicPath = path.join(process.cwd(), "public", file);
    const buffer = await readFile(publicPath).catch(() => null);

    if (buffer) {
      const mime = file.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg";
      return `data:${mime};base64,${buffer.toString("base64")}`;
    }
  }

  return undefined;
}

async function persistBase64Image(input: GenerateInput, base64Image: string, index: number) {
  const cleanBase64 = base64Image.includes(",") ? base64Image.split(",").pop() || "" : base64Image;
  const buffer = Buffer.from(cleanBase64, "base64");
  return persistImageBuffer(input, buffer, index);
}

async function persistRemoteImage(input: GenerateInput, imageUrl: string, index: number) {
  const response = await fetch(imageUrl);

  if (!response.ok) {
    return imageUrl;
  }

  return persistImageBuffer(input, Buffer.from(await response.arrayBuffer()), index);
}

async function persistImageBuffer(input: GenerateInput, buffer: Buffer, index: number) {
  const uploadDir = path.join(process.cwd(), "public", "uploads", input.userId);
  const suffix = index > 0 ? `-${index + 1}` : "";
  const filename = `${input.taskId}-seedream${suffix}.png`;

  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), buffer);

  return `/uploads/${input.userId}/${filename}`;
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
