import { FileText, Grid2X2, ImageIcon, Mic2, Play, Plus, Search, Video, type LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { DEMO_USER_ID, getOrCreateDemoUser } from "@/lib/credits";
import { listProjects } from "@/lib/projects";

const filters: Array<{ value: string; label: string; icon: LucideIcon }> = [
  { value: "ALL", label: "全部", icon: Grid2X2 },
  { value: "IMAGE", label: "图片作品", icon: ImageIcon },
  { value: "VIDEO", label: "视频作品", icon: Video },
  { value: "VOICE", label: "语音作品", icon: Mic2 },
  { value: "TEXT", label: "文字作品", icon: FileText },
];

const sceneByType: Record<string, string> = {
  IMAGE: "art-portrait",
  VIDEO: "art-house",
  VOICE: "art-wave",
  TEXT: "bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-700",
};

const labelByType: Record<string, string> = {
  IMAGE: "图片作品",
  VIDEO: "视频作品",
  VOICE: "语音作品",
  TEXT: "文字作品",
};

type ProjectsPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  await getOrCreateDemoUser();
  const params = (await searchParams) || {};
  const type = firstParam(params.type) || "ALL";
  const projects = await listProjects(DEMO_USER_ID);
  const visibleProjects = type === "ALL" ? projects : projects.filter((project) => project.type === type);

  return (
    <>
      <PageHeader
        title="我的项目"
        description="我的项目用于归档 AI 生成后的输出作品。素材库负责输入素材，这里负责保存、查看和继续使用生成结果。"
      />
      <section className="mx-auto max-w-[1440px] px-5 pb-16 pt-8 lg:px-10">
        <div className="mb-8 flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            {filters.map((filter) => (
              <a
                key={filter.value}
                href={filter.value === "ALL" ? "/projects" : `/projects?type=${filter.value}`}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${
                  type === filter.value ? "bg-violet-100 text-brand" : "text-slate-600 hover:bg-white/70"
                }`}
              >
                <filter.icon className="size-5" />
                {filter.label}
              </a>
            ))}
          </div>

          <div className="flex min-w-[320px] items-center gap-3 rounded-2xl border border-line bg-white/72 px-4 py-3 shadow-soft">
            <Search className="size-5 text-slate-500" />
            <input className="w-full bg-transparent text-sm outline-none" placeholder="搜索你的项目..." />
          </div>
        </div>

        {visibleProjects.length === 0 ? (
          <div className="grid min-h-[420px] place-items-center rounded-[30px] border border-dashed border-violet-100 bg-white/48 text-center shadow-soft">
            <div>
              <FileText className="mx-auto size-12 text-brand" />
              <h2 className="mt-5 text-xl font-semibold text-ink">还没有保存的项目</h2>
              <p className="mt-2 text-sm text-slate-500">在创作工作台生成结果后，点击“保存项目”即可在这里查看输出作品。</p>
              <a
                href="/workspace"
                className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white"
              >
                <Plus className="size-4" />
                去创作
              </a>
            </div>
          </div>
        ) : (
          <div className="columns-1 gap-6 md:columns-2 xl:columns-4">
            {visibleProjects.map((project) => {
              const projectType = project.type || "TEXT";
              const output = project.tasks[0]?.output as { outputText?: string; body?: string; outputUrl?: string } | null;
              const preview = output?.outputText || output?.body || project.description || "";

              return (
                <a key={project.id} href={`/projects/${project.id}`} className="mb-6 block break-inside-avoid overflow-hidden rounded-2xl bg-white/78 shadow-soft transition hover:-translate-y-0.5 hover:shadow-studio">
                  <div className={`relative ${projectType === "TEXT" ? "min-h-[240px] p-5" : "h-[260px]"} ${sceneByType[projectType] || sceneByType.TEXT}`}>
                    <span className="absolute bottom-4 left-4 rounded-lg bg-white/28 px-3 py-1 text-sm font-semibold text-white backdrop-blur-md">
                      {labelByType[projectType] || "项目"}
                    </span>
                    {projectType === "VIDEO" ? (
                      <span className="absolute inset-0 m-auto grid size-14 place-items-center rounded-full bg-white/72 text-slate-700 backdrop-blur-md">
                        <Play className="size-7 fill-current" />
                      </span>
                    ) : null}
                    {projectType === "TEXT" ? <p className="line-clamp-6 whitespace-pre-wrap pr-2 text-sm leading-6 text-white/86">{preview}</p> : null}
                  </div>
                  <div className="p-5">
                    <h2 className="font-semibold text-ink">{project.title}</h2>
                    <p className="mt-3 text-sm text-slate-500">{project.createdAt.toLocaleString("zh-CN")}</p>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-400">{project.tasks[0]?.model.name || "已保存项目"}</p>
                  </div>
                </a>
              );
            })}
          </div>
        )}

        <a
          href="/workspace"
          className="fixed bottom-8 right-8 grid size-16 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-500 text-white shadow-studio"
          title="新建创作"
        >
          <Plus className="size-8" />
        </a>
      </section>
    </>
  );
}
