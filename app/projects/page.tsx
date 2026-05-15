import { Grid2X2, Heart, ImageIcon, List, Mic2, MoreHorizontal, Play, Search, Video, type LucideIcon } from "lucide-react";

const filters: Array<{ label: string; icon: LucideIcon }> = [
  { label: "全部", icon: Grid2X2 },
  { label: "图片", icon: ImageIcon },
  { label: "视频", icon: Video },
  { label: "语音", icon: Mic2 },
  { label: "收藏夹", icon: Heart },
];

const works = [
  { title: "梦境花园的精灵", meta: "2026-05-21 10:30", size: "1024 x 1536", type: "图片", scene: "art-portrait", tall: true },
  { title: "星月城堡", meta: "2026-05-21 09:15", size: "1024 x 1024", type: "图片", scene: "art-castle" },
  { title: "花海中的宇航员", meta: "2026-05-21 08:45", size: "1024 x 1536", type: "图片", scene: "art-orbit", tall: true },
  { title: "未来居所概念短片", meta: "2026-05-20 22:30", size: "1920 x 1080", type: "视频", scene: "art-house", video: true },
  { title: "深夜电台陪伴节目", meta: "2026-05-20 21:15", size: "01:24", type: "语音", scene: "art-wave" },
  { title: "光影诗人", meta: "2026-05-20 20:30", size: "1024 x 1536", type: "图片", scene: "art-portrait" },
  { title: "赛博都市漫游", meta: "2026-05-20 19:45", size: "1920 x 1080", type: "视频", scene: "art-house", video: true },
  { title: "星际漫游者", meta: "2026-05-20 18:20", size: "1024 x 1365", type: "图片", scene: "art-planet" },
];

export default function ProjectsPage() {
  return (
    <section className="mx-auto max-w-[1440px] px-5 pb-16 pt-8 lg:px-10">
      <div className="mb-10 flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="flex items-center gap-3 text-4xl font-semibold text-ink">
            我的作品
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
            <input className="w-full bg-transparent text-sm outline-none" placeholder="搜索你的作品..." />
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

      <div className="columns-1 gap-6 md:columns-2 xl:columns-4">
        {works.map((work) => (
          <article key={work.title} className="mb-6 break-inside-avoid overflow-hidden rounded-2xl bg-white/78 shadow-soft">
            <div className={`relative ${work.tall ? "h-[370px]" : "h-[260px]"} ${work.scene}`}>
              <span className="absolute bottom-4 left-4 rounded-lg bg-white/28 px-3 py-1 text-sm font-semibold text-white backdrop-blur-md">
                {work.type}
              </span>
              {work.video ? (
                <span className="absolute inset-0 m-auto grid size-14 place-items-center rounded-full bg-white/72 text-slate-700 backdrop-blur-md">
                  <Play className="size-7 fill-current" />
                </span>
              ) : null}
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-semibold text-ink">{work.title}</h2>
                  <p className="mt-3 text-sm text-slate-500">{work.meta}</p>
                </div>
                <MoreHorizontal className="size-5 text-slate-500" />
              </div>
              <p className="mt-2 text-sm text-slate-400">{work.size}</p>
            </div>
          </article>
        ))}
      </div>

      <button className="fixed bottom-8 right-8 grid size-16 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-500 text-white shadow-studio">
        <span className="text-4xl leading-none">+</span>
      </button>
    </section>
  );
}
