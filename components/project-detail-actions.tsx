"use client";

import { useState } from "react";
import { Copy, Download } from "lucide-react";

type ProjectDetailActionsProps = {
  text: string;
  downloadUrl?: string;
  filename: string;
};

export function ProjectDetailActions({ text, downloadUrl, filename }: ProjectDetailActionsProps) {
  const [message, setMessage] = useState("");

  async function copyText() {
    if (!text.trim()) {
      setMessage("当前没有可复制的文本。");
      return;
    }

    await navigator.clipboard.writeText(text);
    setMessage("已复制到剪贴板。");
  }

  function downloadResult() {
    if (downloadUrl?.startsWith("/uploads/")) {
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = safeFilename(filename);
      link.click();
      setMessage("已开始下载结果。");
      return;
    }

    const blob = new Blob([text || filename], { type: "text/plain;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `${safeFilename(filename)}.txt`;
    link.click();
    URL.revokeObjectURL(objectUrl);
    setMessage("已导出结果文本。");
  }

  return (
    <div className="mt-4 grid gap-3">
      <button type="button" onClick={copyText} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white">
        <Copy className="size-4" />
        复制文本
      </button>
      <button type="button" onClick={downloadResult} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-sm font-semibold text-slate-600">
        <Download className="size-4" />
        下载结果
      </button>
      {message ? <p className="text-sm font-semibold text-slate-500">{message}</p> : null}
    </div>
  );
}

function safeFilename(value: string) {
  return value.trim().replace(/[\\/:*?"<>|]/g, "-") || "ai-result";
}
