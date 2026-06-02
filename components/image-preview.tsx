"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Maximize2, Minus, Plus, RotateCcw, RotateCw, X } from "lucide-react";

type ImagePreviewProps = {
  src: string;
  alt: string;
  title?: string;
  className?: string;
  imageClassName?: string;
  fit?: "cover" | "contain";
  roundedClassName?: string;
};

const zoomSteps = [25, 50, 75, 100, 125, 150, 200, 300];

export function ImagePreview({
  src,
  alt,
  title,
  className = "",
  imageClassName = "",
  fit = "cover",
  roundedClassName = "rounded-2xl",
}: ImagePreviewProps) {
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
      if (event.key === "+" || event.key === "=") setZoom((value) => clampZoom(value + 25));
      if (event.key === "-") setZoom((value) => clampZoom(value - 25));
      if (event.key === "1") setZoom(100);
      if (event.key.toLowerCase() === "r") setRotation((value) => value + 90);
      if (event.key === "0") {
        setZoom(100);
        setRotation(0);
      }
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const objectFitClassName = fit === "contain" ? "object-contain" : "object-cover";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`group relative block overflow-hidden ${roundedClassName} ${className}`}
        title="查看大图"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className={`h-full w-full ${objectFitClassName} ${imageClassName}`} />
        <span className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-slate-950/48 text-white opacity-0 shadow-sm backdrop-blur transition group-hover:opacity-100">
          <Maximize2 className="size-4" />
        </span>
      </button>

      {open ? (
        <ImageLightbox
          src={src}
          alt={alt}
          title={title || alt}
          zoom={zoom}
          rotation={rotation}
          onClose={() => setOpen(false)}
          onZoomChange={setZoom}
          onRotationChange={setRotation}
        />
      ) : null}
    </>
  );
}

function ImageLightbox({
  src,
  alt,
  title,
  zoom,
  rotation,
  onClose,
  onZoomChange,
  onRotationChange,
}: {
  src: string;
  alt: string;
  title: string;
  zoom: number;
  rotation: number;
  onClose: () => void;
  onZoomChange: (zoom: number) => void;
  onRotationChange: (rotation: number) => void;
}) {
  const normalizedRotation = useMemo(() => ((rotation % 360) + 360) % 360, [rotation]);

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-slate-950/82 p-4 text-white backdrop-blur-xl">
      <div className="flex shrink-0 flex-wrap items-center gap-2 rounded-3xl border border-white/10 bg-white/10 px-3 py-3 shadow-[0_24px_90px_rgba(0,0,0,0.28)]">
        <div className="min-w-0 flex-1 px-2">
          <div className="truncate text-sm font-semibold">{title}</div>
          <div className="mt-1 text-xs font-semibold text-white/50">
            {zoom}% · 旋转 {normalizedRotation}°
          </div>
        </div>
        <IconButton label="缩小" onClick={() => onZoomChange(clampZoom(zoom - 25))}>
          <Minus className="size-4" />
        </IconButton>
        <select
          value={String(zoom)}
          onChange={(event) => onZoomChange(clampZoom(Number(event.target.value)))}
          className="h-10 rounded-2xl border border-white/10 bg-white/12 px-3 text-xs font-semibold text-white outline-none"
          title="缩放比例"
        >
          {zoomSteps.map((step) => (
            <option key={step} value={step} className="text-slate-900">
              {step === 100 ? "1:1 · 100%" : `${step}%`}
            </option>
          ))}
        </select>
        <IconButton label="放大" onClick={() => onZoomChange(clampZoom(zoom + 25))}>
          <Plus className="size-4" />
        </IconButton>
        <button
          type="button"
          onClick={() => {
            onZoomChange(100);
            onRotationChange(0);
          }}
          className="h-10 rounded-2xl border border-white/10 bg-white/12 px-3 text-xs font-semibold text-white transition hover:bg-white/18"
          title="恢复 1:1"
        >
          1:1
        </button>
        <IconButton label="逆时针旋转" onClick={() => onRotationChange(rotation - 90)}>
          <RotateCcw className="size-4" />
        </IconButton>
        <IconButton label="顺时针旋转" onClick={() => onRotationChange(rotation + 90)}>
          <RotateCw className="size-4" />
        </IconButton>
        <IconButton label="关闭" onClick={onClose}>
          <X className="size-4" />
        </IconButton>
      </div>

      <button type="button" className="mt-4 min-h-0 flex-1 overflow-auto rounded-3xl bg-slate-950/40 p-8" onClick={onClose} title="关闭预览">
        <span className="flex min-h-full min-w-full items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[72vh] max-w-full select-none object-contain shadow-[0_30px_120px_rgba(0,0,0,0.45)]"
            style={{
              transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
              transformOrigin: "center center",
              transition: "transform 180ms ease",
            }}
            draggable={false}
          />
        </span>
      </button>
    </div>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className="grid size-10 place-items-center rounded-2xl border border-white/10 bg-white/12 text-white transition hover:bg-white/18"
    >
      {children}
    </button>
  );
}

function clampZoom(value: number) {
  if (!Number.isFinite(value)) {
    return 100;
  }

  return Math.max(25, Math.min(300, Math.round(value)));
}
