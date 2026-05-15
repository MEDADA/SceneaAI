import Link from "next/link";
import {
  ArrowRight,
  Heart,
  ImageIcon,
  type LucideIcon,
  Mic2,
  PlayCircle,
  Sparkles,
  Video,
} from "lucide-react";

const heroCards = [
  {
    title: "图片生成",
    desc: "从文字到图像，创造视觉奇迹",
    href: "/workspace?model=image-fast",
    art: "from-violet-100 via-fuchsia-100 to-indigo-100",
    scene: "art-orbit",
    icon: ImageIcon,
  },
  {
    title: "视频生成",
    desc: "让想象动起来，生成精彩视频",
    href: "/workspace?model=video-product",
    art: "from-sky-100 via-blue-100 to-cyan-50",
    scene: "art-house",
    icon: Video,
  },
  {
    title: "语音生成",
    desc: "文字转语音，声音传递情感",
    href: "/workspace?model=voice-ad",
    art: "from-orange-50 via-rose-50 to-amber-50",
    scene: "art-wave",
    icon: Mic2,
  },
];

const inspirations = [
  { title: "梦境城堡", meta: "2.1k", scene: "art-castle" },
  { title: "未来探索者", meta: "1.8k", scene: "art-orbit", video: true },
  { title: "光影诗人", meta: "3.2k", scene: "art-portrait" },
  { title: "设计师阿杰", meta: "1.2k", scene: "art-house", video: true },
  { title: "星空漫游者", meta: "947", scene: "art-planet" },
];

const quickStarts: Array<{ title: string; desc: string; icon: LucideIcon; color: string }> = [
  { title: "文生图", desc: "输入描述 生成图片", icon: ImageIcon, color: "bg-violet-100 text-violet-700" },
  { title: "图生图", desc: "上传图片 生成新图", icon: ImageIcon, color: "bg-rose-100 text-rose-700" },
  { title: "文生视频", desc: "输入描述 生成视频", icon: Video, color: "bg-indigo-100 text-indigo-700" },
  { title: "图生视频", desc: "上传图片 生成视频", icon: PlayCircle, color: "bg-blue-100 text-blue-700" },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-[1580px] px-5 pb-16 pt-8 lg:px-10">
      <section className="grid gap-8">
        <div className="max-w-[520px]">
          <h1 className="text-5xl font-semibold leading-tight tracking-normal text-ink md:text-6xl">
            想象无界
            <br />
            创作无限
          </h1>
          <div className="mt-2 h-2 w-28 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-300" />
          <p className="mt-5 text-lg text-slate-500">一站式 AI 生成平台，激发你的无限创意</p>
        </div>

        <div className="grid gap-6 xl:grid-cols-3">
          {heroCards.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className={`group relative min-h-[260px] overflow-hidden rounded-[26px] border border-white/70 bg-gradient-to-br ${card.art} p-9 shadow-soft transition hover:-translate-y-1 hover:shadow-studio`}
            >
              <div className={`absolute inset-x-10 bottom-8 top-24 rounded-[28px] opacity-70 blur-[1px] ${card.scene}`} />
              <div className="relative z-10">
                <card.icon className="mb-6 size-8 text-ink/80" />
                <h2 className="text-3xl font-semibold text-ink">{card.title}</h2>
                <p className="mt-3 text-base text-slate-600">{card.desc}</p>
              </div>
              <span className="absolute bottom-9 left-9 z-10 grid size-14 place-items-center rounded-full bg-white text-brand shadow-soft transition group-hover:translate-x-1">
                <ArrowRight className="size-5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <h2 className="text-2xl font-semibold text-ink">灵感探索</h2>
            <div className="hidden items-center gap-6 text-sm font-semibold text-slate-500 md:flex">
              <span className="rounded-full bg-white px-5 py-2 text-brand shadow-soft">精选</span>
              <span>最新</span>
              <span>图片</span>
              <span>视频</span>
              <span>语音</span>
            </div>
          </div>
          <Link href="/projects" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500">
            查看全部
            <ArrowRight className="size-4" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {inspirations.map((item) => (
            <article key={item.title} className={`relative h-[184px] overflow-hidden rounded-2xl shadow-soft ${item.scene}`}>
              {item.video ? (
                <span className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-white/85 text-slate-700">
                  <PlayCircle className="size-5" />
                </span>
              ) : null}
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-4 text-white">
                <span className="font-semibold">@ {item.title}</span>
                <span className="inline-flex items-center gap-1 text-sm">
                  <Heart className="size-4" />
                  {item.meta}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-8 grid gap-5 xl:grid-cols-[300px_1fr]">
        <div className="glass-panel rounded-3xl p-6">
          <h2 className="text-lg font-semibold text-ink">今日创作</h2>
          <div className="mt-5 flex items-center gap-4">
            <div className="grid size-20 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-400 text-sm font-semibold text-white">
              12/50
            </div>
            <div>
              <p className="text-2xl font-semibold text-ink">12/50</p>
              <p className="mt-1 text-sm text-slate-500">今日已使用次数</p>
            </div>
          </div>
          <Link href="/pricing" className="mt-5 inline-flex items-center gap-2 rounded-full bg-violet-100 px-4 py-2 text-sm font-semibold text-brand">
            升级套餐
            <ArrowRight className="size-4" />
          </Link>
        </div>

        <div className="glass-panel rounded-3xl p-6">
          <h2 className="text-lg font-semibold text-ink">快速开始</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {quickStarts.map((item) => (
              <Link key={item.title} href="/workspace" className="rounded-2xl border border-white/70 bg-white/62 p-5 transition hover:-translate-y-0.5 hover:shadow-soft">
                <span className={`grid size-12 place-items-center rounded-2xl ${item.color}`}>
                  <item.icon className="size-5" />
                </span>
                <h3 className="mt-4 font-semibold text-ink">{item.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{item.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
