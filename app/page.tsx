import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Blocks,
  CreditCard,
  FileText,
  ImageIcon,
  Library,
  Mic2,
  PlayCircle,
  Sparkles,
  Video,
  type LucideIcon,
} from "lucide-react";
import { mockModels, mockTemplates } from "@/lib/mock-data";
import type { CreatorType } from "@/lib/types";
import { typeDescriptions, typeLabels } from "@/lib/utils";

const creatorEntrances: Array<{
  type: CreatorType;
  title: string;
  desc: string;
  href: string;
  icon: LucideIcon;
  art: string;
  scene: string;
  capabilities: string[];
}> = [
  {
    type: "IMAGE",
    title: "图片创作",
    desc: "封面、海报、商品图、人像写实与背景生成。",
    href: "/workspace?mode=IMAGE&model=image-fast",
    icon: ImageIcon,
    art: "from-violet-100 via-fuchsia-100 to-indigo-100",
    scene: "art-orbit",
    capabilities: ["文生图", "图生图", "商品主图"],
  },
  {
    type: "VIDEO",
    title: "视频创作",
    desc: "图生视频、产品展示、短片分镜与口播脚本。",
    href: "/workspace?mode=VIDEO&model=video-product",
    icon: Video,
    art: "from-sky-100 via-blue-100 to-cyan-50",
    scene: "art-house",
    capabilities: ["图生视频", "分镜", "产品展示"],
  },
  {
    type: "VOICE",
    title: "语音创作",
    desc: "广告配音、情绪旁白、口播音频和品牌解说。",
    href: "/workspace?mode=VOICE&model=volcengine-tts-meilinvyou",
    icon: Mic2,
    art: "from-orange-50 via-rose-50 to-amber-50",
    scene: "art-wave",
    capabilities: ["配音", "旁白", "口播"],
  },
  {
    type: "TEXT",
    title: "文字创作",
    desc: "标题、脚本、投流文案、卖点提炼与 A/B 版本。",
    href: "/workspace?mode=TEXT&template=xhs-viral-title&model=volcengine-doubao-seed-1-6-flash",
    icon: FileText,
    art: "from-emerald-50 via-teal-50 to-violet-50",
    scene: "art-planet",
    capabilities: ["标题", "广告文案", "短视频脚本"],
  },
];

const workflow = [
  {
    title: "选模型",
    desc: "模型广场展示真实厂商模型，比较价格、速度、质量和接入状态。",
    icon: Blocks,
    href: "/models",
  },
  {
    title: "套模板",
    desc: "模板中心承载小红书、抖音、电商、广告等 Prompt 工作流。",
    icon: Library,
    href: "/templates",
  },
  {
    title: "看积分",
    desc: "生成前显示预计消耗，余额不足时禁止生成并引导充值。",
    icon: CreditCard,
    href: "/pricing",
  },
];

const projectExamples = [
  { title: "小红书探店封面", meta: "图片 · 已保存项目", scene: "art-castle" },
  { title: "新品投流文案", meta: "文字 · 3 个版本", scene: "art-portrait" },
  { title: "产品展示短片", meta: "视频 · 5 秒", scene: "art-house" },
  { title: "门店活动配音", meta: "语音 · 30 秒", scene: "art-wave" },
];

export default function HomePage() {
  const hotModels = mockModels.filter((model) => model.isHot || model.isRecommended).slice(0, 4);
  const hotTemplates = mockTemplates.slice(0, 4);

  return (
    <div className="mx-auto max-w-[1580px] px-5 pb-16 pt-8 lg:px-10">
      <section className="grid gap-8">
        <div className="max-w-[760px]">
          <h1 className="text-5xl font-semibold leading-tight tracking-normal text-ink md:text-6xl">
            选模型，套模板
            <br />
            一键出作品
          </h1>
          <div className="mt-3 h-2 w-32 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-300" />
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-500">
            聚合图片、视频、语音、文字 AI 模型，并用 Prompt 工作流模板降低创作门槛。
          </p>
          <div className="mt-7 grid max-w-2xl gap-3 sm:grid-cols-2">
            <Link
              href="/models"
              className="inline-flex items-center justify-between rounded-2xl bg-ink px-5 py-4 text-sm font-semibold text-white shadow-studio"
            >
              查看模型广场
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/templates"
              className="inline-flex items-center justify-between rounded-2xl border border-white/80 bg-white/75 px-5 py-4 text-sm font-semibold text-ink shadow-soft"
            >
              查看模板中心
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-4">
          {creatorEntrances.map((card) => (
            <Link
              key={card.type}
              href={card.href}
              className={`group relative min-h-[246px] overflow-hidden rounded-[26px] border border-white/70 bg-gradient-to-br ${card.art} p-7 shadow-soft transition hover:-translate-y-1 hover:shadow-studio`}
            >
              <div className={`absolute inset-x-8 bottom-7 top-24 rounded-[28px] opacity-65 blur-[1px] ${card.scene}`} />
              <div className="relative z-10">
                <card.icon className="mb-5 size-8 text-ink/80" />
                <h2 className="text-2xl font-semibold text-ink">{card.title}</h2>
                <p className="mt-3 min-h-14 text-sm leading-6 text-slate-600">{card.desc}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {card.capabilities.map((item) => (
                    <span key={item} className="rounded-full bg-white/72 px-3 py-1 text-xs font-semibold text-slate-600">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <span className="absolute bottom-7 right-7 z-10 grid size-12 place-items-center rounded-full bg-white text-brand shadow-soft transition group-hover:translate-x-1">
                <ArrowRight className="size-5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-9 grid gap-5 lg:grid-cols-3">
        {workflow.map((item) => (
          <Link key={item.title} href={item.href} className="glass-panel rounded-3xl p-6 transition hover:-translate-y-0.5 hover:shadow-soft">
            <span className="grid size-12 place-items-center rounded-2xl bg-violet-100 text-brand">
              <item.icon className="size-5" />
            </span>
            <h2 className="mt-5 text-xl font-semibold text-ink">{item.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{item.desc}</p>
          </Link>
        ))}
      </section>

      <section className="mt-12 grid gap-8 xl:grid-cols-[1fr_420px]">
        <div>
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="text-2xl font-semibold text-ink">热门模型</h2>
            <Link href="/models" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500">
              查看模型广场
              <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {hotModels.map((model) => (
              <Link
                key={model.id}
                href={`/workspace?mode=${model.type}&model=${model.id}`}
                className="rounded-3xl border border-white/75 bg-white/68 p-5 shadow-soft transition hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-xs font-semibold text-brand">
                      {model.vendor} · {typeLabels[model.type]}模型
                    </span>
                    <h3 className="mt-2 text-lg font-semibold text-ink">{model.name}</h3>
                  </div>
                  <span className="rounded-2xl bg-violet-50 px-3 py-2 text-sm font-semibold text-brand">
                    {model.pricePerUse} 积分/次
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-500">{model.description}</p>
              </Link>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-ink">会员和积分</h2>
            <Sparkles className="size-5 text-brand" />
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            每个模型独立定价，生成前展示预计消耗；任务失败自动退回积分，流水可在后台查看。
          </p>
          <div className="mt-6 rounded-3xl bg-white/70 p-5">
            <p className="text-sm font-semibold text-slate-500">当前示例余额</p>
            <p className="mt-2 text-4xl font-semibold text-ink">1,256</p>
            <p className="mt-1 text-sm text-slate-500">可用于图片、视频、语音和文字模型</p>
          </div>
          <Link
            href="/pricing"
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-400 px-5 py-4 text-sm font-semibold text-white shadow-studio"
          >
            查看积分套餐
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <section className="mt-12">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-2xl font-semibold text-ink">热门模板</h2>
          <Link href="/templates" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500">
            查看模板中心
            <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {hotTemplates.map((template) => (
            <Link
              key={template.id}
              href={`/workspace?mode=${template.type}&template=${template.slug}&model=${template.recommendedModelId}`}
              className="rounded-3xl border border-white/75 bg-white/68 p-5 shadow-soft transition hover:-translate-y-0.5"
            >
              <span className="text-xs font-semibold text-brand">{typeLabels[template.type]} Prompt 模板</span>
              <h3 className="mt-2 text-lg font-semibold text-ink">{template.name}</h3>
              <p className="mt-2 text-sm text-slate-500">{template.category} · {template.goal}</p>
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <BadgeCheck className="size-4" />
                  预计积分
                </span>
                <span className="font-semibold text-ink">{template.estimatedCredits} 积分</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-ink">用户项目案例</h2>
            <p className="mt-2 text-sm text-slate-500">结果会沉淀为项目、素材、历史版本和可继续编辑的工作流。</p>
          </div>
          <Link href="/projects" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500">
            我的项目
            <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {projectExamples.map((item) => (
            <article key={item.title} className="overflow-hidden rounded-3xl border border-white/70 bg-white/62 shadow-soft">
              <div className={`relative h-[184px] ${item.scene}`}>
                {item.meta.startsWith("视频") ? (
                  <span className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-white/85 text-slate-700">
                    <PlayCircle className="size-5" />
                  </span>
                ) : null}
              </div>
              <div className="p-5">
                <h3 className="font-semibold text-ink">{item.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{item.meta}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {creatorEntrances.map((item) => (
          <Link
            key={`scene-${item.type}`}
            href={`/templates?type=${item.type}`}
            className="rounded-3xl bg-white/58 p-5 text-sm text-slate-500 shadow-soft transition hover:-translate-y-0.5"
          >
            <span className="font-semibold text-ink">{item.title}场景</span>
            <span className="mt-2 block">{typeDescriptions[item.type]}</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
