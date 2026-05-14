import { ImageIcon, Mic2, PlaySquare, Upload, type LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";

const assets: Array<{ name: string; type: string; icon: LucideIcon }> = [
  { name: "封面草图 A", type: "IMAGE", icon: ImageIcon },
  { name: "产品展示视频 mock", type: "VIDEO", icon: PlaySquare },
  { name: "广告配音 demo", type: "AUDIO", icon: Mic2 },
];

export default function AssetsPage() {
  return (
    <>
      <PageHeader
        title="素材库"
        description="集中管理用户上传素材、AI 生成素材、下载文件和品牌资产。当前版本先提供页面结构和本地 mock 展示。"
      />
      <section className="mx-auto max-w-7xl px-5 py-8">
        <button className="mb-5 inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-3 text-sm font-semibold text-white">
          <Upload className="size-4" />
          上传素材
        </button>
        <div className="grid gap-4 md:grid-cols-3">
          {assets.map((asset) => (
            <article key={asset.name} className="rounded-lg border border-line bg-white p-5 shadow-sm">
              <div className="grid h-36 place-items-center rounded-lg bg-mist">
                <asset.icon className="size-8 text-brand" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-ink">{asset.name}</h2>
              <p className="mt-1 text-sm text-slate-500">{asset.type}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
