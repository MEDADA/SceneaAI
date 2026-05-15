const DEFAULT_ARK_BASE_URL = "https://ark.cn-beijing.volces.com/api/v3";

export type ArkError = {
  error?: {
    message?: string;
    code?: string;
  };
  message?: string;
};

export function getArkApiKey() {
  return process.env.VOLCENGINE_ARK_API_KEY || process.env.ARK_API_KEY;
}

export function getArkBaseUrl() {
  return (process.env.VOLCENGINE_ARK_BASE_URL || DEFAULT_ARK_BASE_URL).replace(/\/$/, "");
}

export function getConfiguredModel(envName: string, fallback: string) {
  const value = process.env[envName]?.trim();

  if (!value || /你的|endpoint|model|模型/.test(value)) {
    return fallback;
  }

  return value;
}

export async function arkRequest<T>(path: string, init: RequestInit = {}) {
  const apiKey = getArkApiKey();

  if (!apiKey) {
    throw new Error("VOLCENGINE_ARK_API_KEY 未配置。");
  }

  const response = await fetch(`${getArkBaseUrl()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  const data = (await response.json().catch(() => ({}))) as T & ArkError;

  if (!response.ok) {
    throw new Error(data.error?.message || data.message || `火山方舟请求失败：${response.status}`);
  }

  return data;
}
