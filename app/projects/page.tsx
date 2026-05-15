import { FileText, Grid2X2, Heart, ImageIcon, List, Mic2, MoreHorizontal, Play, Search, Video, type LucideIcon } from "lucide-react";
import { DEMO_USER_ID, getOrCreateDemoUser } from "@/lib/credits";
import { listProjects } from "@/lib/projects";

const filters: Array<{ label: string; icon: LucideIcon }> = [
  { label: "全部", icon: Grid2X2 },
  { label: "图片", icon: ImageIcon },
  { label: "视频", icon: Video },
  { label: "语音", icon: Mic2 },
  { label: "文字", icon: FileText },
  { label: "收藏夹", icon: Heart },
];

const sceneByType: Record<string, string> = {
  IMAGE: "art-portrait",
  VIDEO: "art-house",
  VOICE: "art-wave",
  TEXT: "bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-700",
};

const labelByType: Record<string, string> = {
  IMAGE: "图片",
  VIDEO: "视频",
  VOICE: "语音",
  TEXT: "文字",
};

export default async function ProjectsPage() {
  await getOrCreateDemoUser();
  const projects = await listProjects(DEMO_USER_ID);

  return (
    <section className="mx-auto max-w-[1440px] px-5 pb-16 pt-8 lg:px-10">
      <div className="mb-10 flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="flex items-center gap-3 text-4xl font-semibold text-ink">
            我的项目
            <span className="text-violet-500">✦</span>
          </h1>
          <div className="mt-7 flex flex-wrap items-center gap-6">
            {filters.map((filter, index) => (
              <button
                key={filter.label}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${
                  index === 0 ? "bg-violet-100 text-brand" : "text-slate-600 hover:bg-white/70"
                }`}
              >
                <filter.icon className="size-5" />
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex min-w-[320px] items-center gap-3 rounded-2xl border border-line bg-white/72 px-4 py-3 shadow-soft">
            <Search className="size-5 text-slate-500" />
            <input className="w-full bg-transparent text-sm outline-none" placeholder="搜索你的项目..." />
          </div>
          <button className="rounded-2xl border border-line bg-white/72 px-4 py-3 text-sm font-semibold text-slate-600 shadow-soft">
            全部类型
          </button>
          <button className="rounded-2xl border border-line bg-white/72 px-4 py-3 text-sm font-semibold text-slate-600 shadow-soft">
            最新创建
          </button>
          <div className="flex rounded-2xl border border-line bg-white/72 p-1 shadow-soft">
            <button className="grid size-10 place-items-center rounded-xl bg-violet-100 text-brand">
              <Grid2X2 className="size-5" />
            </button>
            <button className="grid size-10 place-items-center rounded-xl text-slate-500">
              <List className="size-5" />
            </button>
          </div>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="grid min-h-[420px] place-items-center rounded-[30px] border border-dashed border-violet-100 bg-white/48 text-center shadow-soft">
          <div>
            <FileText className="mx-auto size-12 text-brand" />
            <h2 className="mt-5 text-xl font-semibold text-ink">还没有保存的项目</h2>
            <p className="mt-2 text-sm text-slate-500">在创作工作台生成结果后，点击“保存为项目”即可在这里查看。</p>
          </div>
        </div>
      ) : (
        <div className="columns-1 gap-6 md:columns-2 xl:columns-4">
          {projects.map((project) => {
            const type = project.type || "TEXT";
            const output = project.tasks[0]?.output as { outputText?: string; body?: string } | null;
            const preview = output?.outputText || output?.body || project.description || "";

            return (
              <article key={project.id} className="mb-6 break-inside-avoid overflow-hidden rounded-2xl bg-white/78 shadow-soft">
                <div className={`relative ${type === "TEXT" ? "min-h-[240px] p-5" : "h-[260px]"} ${sceneByType[type] || sceneByType.TEXT}`}>
                  <span className="absolute bottom-4 left-4 rounded-lg bg-white/28 px-3 py-1 text-sm font-semibold text-white backdrop-blur-md">
                    {labelByType[type] || "项目"}
                  </span>
                  {type === "VIDEO" ? (
                    <span className="absolute inset-0 m-auto grid size-14 place-items-center rounded-full bg-white/72 text-slate-700 backdrop-blur-md">
                      <Play className="size-7 fill-current" />
                    </span>
                  ) : null}
                  {type === "TEXT" ? (
                    <p className="line-clamp-6 whitespace-pre-wrap pr-2 text-sm leading-6 text-white/86">{preview}</p>
                  ) : null}
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-semibold text-ink">{project.title}</h2>
                      <p className="mt-3 text-sm text-slate-500">{project.createdAt.toLocaleString("zh-CN")}</p>
                    </div>
                    <MoreHorizontal className="size-5 text-slate-500" />
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-400">{project.tasks[0]?.model.name || "已保存项目"}</p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <a
        href="/workspace?model=text-xhs-title"
        className="fixed bottom-8 right-8 grid size-16 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-500 text-white shadow-studio"
      >
        <span className="text-4xl leading-none">+</span>
      </a>
    </section>
  );
}
