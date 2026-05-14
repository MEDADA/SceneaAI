import { FolderKanban, Search } from "lucide-react";
import { PageHeader } from "@/components/page-header";

const projects: Array<{ title: string; meta: string; time: string }> = [
  { title: "小红书探店内容包", meta: "图片 · 文字 · 3 个任务", time: "今天" },
  { title: "春季美业投放素材", meta: "海报 · 配音 · 2 个任务", time: "昨天" },
  { title: "新品电商主图测试", meta: "商品图 · 4 个版本", time: "本周" },
];

export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        title="我的项目"
        description="第一版先沉淀生成任务和结果，后续会扩展为文案、图片、视频、语音、参数和历史版本的统一项目空间。"
      />
      <section className="mx-auto max-w-7xl px-5 py-8">
        <div className="mb-5 flex items-center gap-3 rounded-lg border border-line bg-white px-4 py-3">
          <Search className="size-4 text-slate-400" />
          <input className="w-full bg-transparent text-sm outline-none" placeholder="搜索项目" />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {projects.map((project) => (
            <article key={project.title} className="rounded-lg border border-line bg-white p-5 shadow-sm">
              <FolderKanban className="size-6 text-brand" />
              <h2 className="mt-4 text-lg font-semibold text-ink">{project.title}</h2>
              <p className="mt-2 text-sm text-slate-500">{project.meta}</p>
              <p className="mt-5 text-xs font-semibold text-slate-400">{project.time}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
