import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { CreatorType, TemplateType } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const typeLabels: Record<CreatorType, string> = {
  IMAGE: "图片",
  VIDEO: "视频",
  VOICE: "语音",
  TEXT: "文字",
};

export const templateTypeLabels: Record<TemplateType, string> = {
  image: "图片",
  video: "视频",
  voice: "语音",
  text: "文字",
};

export const typeDescriptions: Record<CreatorType, string> = {
  IMAGE: "封面、海报、商品图、人像写实",
  VIDEO: "图生视频、产品展示、短片分镜",
  VOICE: "广告配音、旁白、口播音频",
  TEXT: "标题、脚本、广告文案、卖点提炼",
};
