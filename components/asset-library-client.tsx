"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, FileText, Folder, FolderPlus, ImageIcon, Mic2, PlaySquare, Upload, type LucideIcon } from "lucide-react";
import { ImagePreview } from "@/components/image-preview";

type AssetItem = {
  id: string;
  type: string;
  source: string;
  url: string;
  name: string;
  size: number | null;
  mimeType: string | null;
  createdAt: string;
  folderName: string | null;
  projectTitle: string | null;
  modelName: string | null;
  preview: string;
};

type AssetFolderItem = {
  id: string;
  name: string;
  assetCount: number;
};

const typeFilters = [
  { value: "ALL", label: "全部类型" },
  { value: "IMAGE", label: "图片" },
  { value: "VIDEO", label: "视频" },
];

const iconByType: Record<string, LucideIcon> = {
  IMAGE: ImageIcon,
  VIDEO: PlaySquare,
  AUDIO: Mic2,
  TEXT: FileText,
};

const labelByType: Record<string, string> = {
  IMAGE: "图片",
  VIDEO: "视频",
  AUDIO: "音频",
  TEXT: "文本",
  OTHER: "其他",
};

const surfaceByType: Record<string, string> = {
  IMAGE: "bg-[radial-gradient(circle_at_20%_10%,rgba(129,140,248,.35),transparent_32%),linear-gradient(135deg,#172554,#7c3aed)]",
  VIDEO: "bg-[radial-gradient(circle_at_20%_10%,rgba(45,212,191,.35),transparent_32%),linear-gradient(135deg,#042f2e,#312e81)]",
  AUDIO: "bg-[radial-gradient(circle_at_20%_10%,rgba(244,114,182,.35),transparent_32%),linear-gradient(135deg,#4a044e,#1e1b4b)]",
  TEXT: "bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-700",
  OTHER: "bg-gradient-to-br from-slate-800 to-slate-600",
};

export function AssetLibraryClient({ assets, folders }: { assets: AssetItem[]; folders: AssetFolderItem[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [folderName, setFolderName] = useState("");
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  const type = searchParams.get("type") || "ALL";
  const order = searchParams.get("order") === "asc" ? "asc" : "desc";
  const folderId = searchParams.get("folderId") || "";
  const activeFolder = useMemo(() => folders.find((folder) => folder.id === folderId), [folderId, folders]);

  function updateQuery(next: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(next).forEach(([key, value]) => {
      if (!value) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    router.push(`/assets?${params.toString()}`);
  }

  async function createFolder() {
    const name = folderName.trim();

    if (!name) {
      setMessage("请输入文件夹名称。");
      return;
    }

    setMessage("正在创建文件夹...");

    const response = await fetch("/api/assets/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.ok) {
      setMessage("文件夹创建失败，请稍后重试。");
      return;
    }

    setFolderName("");
    setMessage("文件夹已创建。");
    startTransition(() => router.refresh());
  }

  async function uploadAsset(file: File) {
    setMessage("正在上传素材...");
    const formData = new FormData();
    formData.append("file", file);
    if (folderId) {
      formData.append("folderId", folderId);
    }

    const response = await fetch("/api/assets/upload", {
      method: "POST",
      body: formData,
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.ok) {
      setMessage(result.error === "UNSUPPORTED_FILE_TYPE" ? "目前仅支持图片和视频。" : "上传失败，请检查文件大小和格式。");
      return;
    }

    setMessage("素材已上传。");
    startTransition(() => router.refresh());
  }

  return (
    <section className="mx-auto grid max-w-7xl gap-5 px-5 py-8 xl:grid-cols-[280px_1fr]">
      <aside className="space-y-4">
        <div className="rounded-lg border border-line bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">我的文件夹</h2>
            <FolderPlus className="size-4 text-slate-400" />
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-500">素材库只保存你上传的图片和视频，用作工作台输入。</p>
          <div className="mt-4 flex gap-2">
            <input
              value={folderName}
              onChange={(event) => setFolderName(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand"
              placeholder="新建文件夹"
            />
            <button
              type="button"
              onClick={createFolder}
              disabled={isPending}
              className="rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              新建
            </button>
          </div>
          <div className="mt-4 grid gap-1">
            <button
              type="button"
              onClick={() => updateQuery({ folderId: null })}
              className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${
                !folderId ? "bg-slate-100 font-semibold text-ink" : "text-slate-500 hover:bg-slate-50"
              }`}
            >
              <span>全部文件夹</span>
              <span>{folders.reduce((sum, folder) => sum + folder.assetCount, 0)}</span>
            </button>
            {folders.map((folder) => (
              <button
                key={folder.id}
                type="button"
                onClick={() => updateQuery({ folderId: folder.id })}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${
                  folderId === folder.id ? "bg-slate-100 font-semibold text-ink" : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                <span className="line-clamp-1">{folder.name}</span>
                <span>{folder.assetCount}</span>
              </button>
            ))}
          </div>
        </div>
      </aside>

      <div className="min-w-0 space-y-5">
        <div className="rounded-lg border border-line bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white"
            >
              <Upload className="size-4" />
              上传图片/视频
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  uploadAsset(file);
                }
                event.currentTarget.value = "";
              }}
            />

            <div className="flex flex-wrap gap-2">
              {typeFilters.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => updateQuery({ type: filter.value })}
                  className={`rounded-lg border px-3 py-2 text-sm transition ${
                    type === filter.value ? "border-brand bg-brand text-white" : "border-line bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => updateQuery({ order: order === "asc" ? "desc" : "asc" })}
              className="ml-auto inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-slate-600 hover:border-slate-300"
            >
              {order === "asc" ? <ArrowUp className="size-4" /> : <ArrowDown className="size-4" />}
              {order === "asc" ? "时间正序" : "时间倒序"}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
            <span>我的素材</span>
            <span>·</span>
            <span>{typeFilters.find((filter) => filter.value === type)?.label || "全部类型"}</span>
            {activeFolder ? (
              <>
                <span>·</span>
                <span>{activeFolder.name}</span>
              </>
            ) : null}
            {message ? <span className="font-medium text-brand">{message}</span> : null}
          </div>
        </div>

        {assets.length === 0 ? (
          <div className="grid min-h-[360px] place-items-center rounded-lg border border-dashed border-violet-100 bg-white/70 text-center shadow-sm">
            <div>
              <ImageIcon className="mx-auto size-12 text-brand" />
              <h2 className="mt-5 text-xl font-semibold text-ink">暂无素材</h2>
              <p className="mt-2 text-sm text-slate-500">上传图片或视频后，就可以在图片/视频工作台中作为输入使用。</p>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {assets.map((asset) => {
              const Icon = iconByType[asset.type] || FileText;

              return (
                <article key={asset.id} className="overflow-hidden rounded-lg border border-line bg-white shadow-sm">
                  <div className={`relative grid h-44 place-items-center ${surfaceByType[asset.type] || surfaceByType.OTHER}`}>
                    {asset.type === "IMAGE" && asset.url.startsWith("/uploads/") ? (
                      <ImagePreview src={asset.url} alt={asset.name} title={asset.name || "素材预览"} className="h-full w-full rounded-none" roundedClassName="rounded-none" />
                    ) : (
                      <Icon className="size-10 text-white drop-shadow" />
                    )}
                    <div className="absolute bottom-3 left-3 flex gap-2">
                      <span className="rounded-md bg-white/25 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
                        {labelByType[asset.type] || asset.type}
                      </span>
                      <span className="rounded-md bg-white/25 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">我的素材</span>
                    </div>
                  </div>
                  <div className="p-5">
                    <h2 className="line-clamp-1 text-lg font-semibold text-ink">{asset.name || "上传素材"}</h2>
                    <p className="mt-2 text-sm text-slate-500">
                      {new Date(asset.createdAt).toLocaleString("zh-CN")}
                      {asset.folderName ? ` · ${asset.folderName}` : ""}
                    </p>
                    <p className="mt-2 line-clamp-1 text-xs text-slate-400">{asset.mimeType || asset.url}</p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
