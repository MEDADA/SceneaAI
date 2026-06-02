import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { arkRequest, getConfiguredModel } from "@/lib/model-gateway/providers/volcengine/ark-client";
import type { GenerateInput, GenerateResult, ModelProvider } from "@/lib/model-gateway/types";

type ArkVideoTaskResponse = {
  id?: string;
  task_id?: string;
  model?: string;
  status?: string;
  content?: {
    video_url?: string;
  };
  error?: {
    message?: string;
  };
  message?: string;
};

const providerModelById: Record<string, string> = {
  "video-product": "doubao-seedance-1-0-pro-250528",
};

export class VolcengineVideoProvider implements ModelProvider {
  async generate(input: GenerateInput): Promise<GenerateResult> {
    if (input.model.type !== "VIDEO") {
      return failed(input, "VolcengineVideoProvider only supports VIDEO models.");
    }

    try {
      const model = resolveArkModel(input);
      const created = await arkRequest<ArkVideoTaskResponse>("/contents/generations/tasks", {
        method: "POST",
        body: JSON.stringify({
          model,
          content: [{ type: "text", text: buildPrompt(input) }],
          resolution: resolveResolution(input),
          ratio: resolveRatio(input.params?.ratio),
          duration: resolveDuration(input),
          seed: -1,
          watermark: false,
          generate_audio: false,
        }),
      });
      const externalTaskId = created.id || created.task_id;

      if (!externalTaskId) {
        return failed(input, "Volcengine video model did not return a task id.");
      }

      const finalTask = await pollVideoTask(externalTaskId);

      if (!isSucceeded(finalTask.status)) {
        return {
          taskId: input.taskId,
          status: "completed",
          outputType: "video",
          outputUrl: `ark-task://${externalTaskId}`,
          outputText: `视频任务已提交，火山方舟任务 ${externalTaskId} 当前状态：${finalTask.status || created.status || "processing"}。`,
          output: {
            provider: input.model.provider,
            model,
            externalTaskId,
            externalStatus: finalTask.status || created.status || "processing",
          },
          provider: input.model.provider,
          modelId: input.model.id,
        };
      }

      const videoUrl = finalTask.content?.video_url;
      const outputUrl = videoUrl ? await persistRemoteVideo(input, videoUrl) : "";

      if (!outputUrl) {
        return failed(input, "Volcengine video task succeeded but did not return a video url.");
      }

      return {
        taskId: input.taskId,
        status: "completed",
        outputType: "video",
        outputUrl,
        outputText: input.prompt ? `Video generated from: ${input.prompt}` : "Video generated.",
        output: {
          provider: input.model.provider,
          model,
          externalTaskId,
          externalStatus: finalTask.status,
          sourceUrl: videoUrl,
        },
        provider: input.model.provider,
        modelId: input.model.id,
      };
    } catch (error) {
      return failed(input, error instanceof Error ? error.message : "Volcengine video generation failed.");
    }
  }
}

function resolveArkModel(input: GenerateInput) {
  return getConfiguredModel(
    "VOLCENGINE_VIDEO_FAST_MODEL",
    input.model.providerModelId || providerModelById[input.model.id] || providerModelById["video-product"],
  );
}

function buildPrompt(input: GenerateInput) {
  return input.prompt?.trim() || "A clean product video, smooth camera movement, commercial lighting.";
}

function resolveRatio(ratio: unknown) {
  if (ratio === "9:16" || ratio === "1:1" || ratio === "4:3" || ratio === "3:4") {
    return ratio;
  }

  return "16:9";
}

function resolveResolution(input: GenerateInput) {
  return input.params?.quality === "高清" ? "720p" : "480p";
}

function resolveDuration(input: GenerateInput) {
  const raw = Number(input.params?.duration || 5);
  return Math.max(2, Math.min(Number.isFinite(raw) ? raw : 5, 8));
}

async function pollVideoTask(taskId: string) {
  const maxAttempts = Number(process.env.VOLCENGINE_VIDEO_POLL_ATTEMPTS || 12);
  const intervalMs = Number(process.env.VOLCENGINE_VIDEO_POLL_INTERVAL_MS || 5000);
  let latest: ArkVideoTaskResponse = { id: taskId, status: "processing" };

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    latest = await arkRequest<ArkVideoTaskResponse>(`/contents/generations/tasks/${taskId}`, {
      method: "GET",
    });

    if (isTerminal(latest.status)) {
      return latest;
    }
  }

  return latest;
}

function isSucceeded(status?: string) {
  return status === "succeeded" || status === "completed";
}

function isTerminal(status?: string) {
  return isSucceeded(status) || status === "failed" || status === "cancelled";
}

async function persistRemoteVideo(input: GenerateInput, videoUrl: string) {
  const response = await fetch(videoUrl);

  if (!response.ok) {
    return videoUrl;
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads", input.userId);
  const filename = `${input.taskId}-seedance.mp4`;

  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), Buffer.from(await response.arrayBuffer()));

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
