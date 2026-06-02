import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { GenerateInput, GenerateResult, ModelProvider } from "@/lib/model-gateway/types";

const DEFAULT_TTS_ENDPOINT = "https://openspeech.bytedance.com/api/v1/tts";
const DEFAULT_CLUSTER = "volcano_tts";

const providerVoiceById: Record<string, string> = {
  "volcengine-tts-meilinvyou": "zh_female_meilinvyou_emo_v2_mars_bigtts",
  "volcengine-tts-yangguangqingnian": "zh_male_yangguangqingnian_moon_bigtts",
};

type VolcengineTtsResponse = {
  code?: number;
  message?: string;
  data?: string;
  reqid?: string;
  sequence?: number;
  addition?: {
    duration?: string;
  };
};

export class VolcengineTtsProvider implements ModelProvider {
  async generate(input: GenerateInput): Promise<GenerateResult> {
    if (input.model.type !== "VOICE") {
      return failed(input, "VolcengineTtsProvider only supports VOICE models.");
    }

    try {
      const config = getTtsConfig(input);
      const text = buildSpeechText(input);

      if (!text) {
        return failed(input, "请输入需要配音的文本。");
      }

      const response = await fetch(config.endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer;${config.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          app: {
            appid: config.appId,
            token: config.accessToken,
            cluster: config.cluster,
          },
          user: {
            uid: input.userId,
          },
          audio: {
            voice_type: config.voiceType,
            encoding: "mp3",
            speed_ratio: resolveRatio(input.params?.speedRatio, 1),
            volume_ratio: resolveRatio(input.params?.volumeRatio, 1),
            pitch_ratio: resolveRatio(input.params?.pitchRatio, 1),
          },
          request: {
            reqid: input.taskId,
            text,
            text_type: "plain",
            operation: "query",
          },
        }),
      });
      const data = (await response.json().catch(() => ({}))) as VolcengineTtsResponse;

      if (!response.ok || !data.data) {
        return failed(input, data.message || `火山语音合成请求失败：${response.status}`);
      }

      const outputUrl = await persistBase64Audio(input, data.data);

      return {
        taskId: input.taskId,
        status: "completed",
        outputType: "audio",
        outputUrl,
        outputText: `Audio generated from: ${text}`,
        output: {
          provider: input.model.provider,
          voiceType: config.voiceType,
          reqid: data.reqid,
          duration: data.addition?.duration,
        },
        provider: input.model.provider,
        modelId: input.model.id,
      };
    } catch (error) {
      return failed(input, error instanceof Error ? error.message : "Volcengine TTS generation failed.");
    }
  }
}

function getTtsConfig(input: GenerateInput) {
  const appId = process.env.VOLCENGINE_TTS_APP_ID?.trim() || "";
  const accessToken = process.env.VOLCENGINE_TTS_ACCESS_TOKEN?.trim() || "";
  const cluster = getConfiguredValue("VOLCENGINE_TTS_CLUSTER", DEFAULT_CLUSTER);
  const endpoint = getConfiguredValue("VOLCENGINE_TTS_ENDPOINT", DEFAULT_TTS_ENDPOINT);
  const voiceType = resolveVoiceType(input);

  if (isPlaceholder(appId) || isPlaceholder(accessToken)) {
    throw new Error("VOLCENGINE_TTS_APP_ID 或 VOLCENGINE_TTS_ACCESS_TOKEN 未配置。");
  }

  if (isPlaceholder(cluster)) {
    throw new Error("VOLCENGINE_TTS_CLUSTER 未配置。");
  }

  return {
    appId,
    accessToken,
    cluster,
    endpoint,
    voiceType,
  };
}

function resolveVoiceType(input: GenerateInput) {
  if (input.model.id === "volcengine-tts-yangguangqingnian") {
    return getConfiguredValue(
      "VOLCENGINE_TTS_VOICE_YANGGUANGQINGNIAN",
      getConfiguredValue("VOLCENGINE_TTS_VOICE_STORY", input.model.providerModelId || providerVoiceById["volcengine-tts-yangguangqingnian"]),
    );
  }

  return getConfiguredValue(
    "VOLCENGINE_TTS_VOICE_MEILINVYOU",
    getConfiguredValue("VOLCENGINE_TTS_VOICE_AD", input.model.providerModelId || providerVoiceById["volcengine-tts-meilinvyou"]),
  );
}

function getConfiguredValue(envName: string, fallback: string) {
  const value = process.env[envName]?.trim();
  return value && !isPlaceholder(value) ? value : fallback;
}

function isPlaceholder(value: string) {
  if (!value) return true;
  return /你的|请填|示例|placeholder|appid|access.?token|voice.?type/i.test(value);
}

function buildSpeechText(input: GenerateInput) {
  return (input.prompt || "").replace(/\s+/g, " ").trim().slice(0, 1200);
}

function resolveRatio(value: unknown, fallback: number) {
  const ratio = Number(value);
  if (!Number.isFinite(ratio)) return fallback;
  return Math.max(0.5, Math.min(ratio, 2));
}

async function persistBase64Audio(input: GenerateInput, base64Audio: string) {
  const cleanBase64 = base64Audio.includes(",") ? base64Audio.split(",").pop() || "" : base64Audio;
  const buffer = Buffer.from(cleanBase64, "base64");
  const uploadDir = path.join(process.cwd(), "public", "uploads", input.userId);
  const filename = `${input.taskId}-volcengine-tts.mp3`;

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
