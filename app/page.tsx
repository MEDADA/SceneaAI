import Link from "next/link";
import {
  ArrowRight,
  Blocks,
  CheckCircle2,
  CreditCard,
  FileText,
  ImageIcon,
  Mic2,
  PlaySquare,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { ModelCard } from "@/components/model-card";
import { TemplateCard } from "@/components/template-card";
import { mockModels, mockTemplates } from "@/lib/mock-data";

const quickEntries = [
  { href: "/models?type=IMAGE", label: "图片创作", icon: ImageIcon, text: "封面、海报、商品图" },
  { href: "/models?type=VIDEO", label: "视频创作", icon: PlaySquare, text: "图生视频、产品展示" },
  { href: "/models?type=VOICE", label: "语音创作", icon: Mic2, text: "配音、旁白、口播" },
  { href: "/models?type=TEXT", label: "文字创作", icon: FileText, text: "标题、脚本、文案" },
  { href: "/models", label: "模型广场", icon: Blocks, text: "按模型自由创作" },
  { href: "/templates", label: "模板中心", icon: Sparkles, text: "按场景一键生成" },
];

const workflow = [
  ["选择入口", "按模型自由创作，或按模板从场景表单开始。"],
  ["透明预估", "生成前展示模型单价、数量、预计消耗和当前余额。"],
  ["沉淀资产", "结果进入项目、任务历史和素材库，方便继续编辑。"],
];

export default function HomePage() {
  const hotModels = mockModels.filter((model) => model.isHot).slice(0, 3);
  const hotTemplates = mockTemplates.slice(0, 3);

  return (
    <div className="bg-mist">
      <section className="overflow-hidden border-b border-line bg-white">
        <div className="studio-grid mx-auto grid max-w-7xl gap-10 px-5 py-14 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div>
            <h1 className="max-w-4xl text-5xl font-semibold leading-tight tracking-normal text-ink md:text-7xl">
              选模型，套模板，一键出作品
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              聚合图片、视频、语音、文字 AI 模型，把提示词、参数、积分和结果沉淀进同一个创作工作流。
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/workspace"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-semibold text-white shadow-studio transition hover:bg-graphite"
              >
                打开工作台
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/templates"
                className="inline-flex items-center justify-center rounded-lg border border-line bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-slate-50"
              >
                浏览模板中心
              </Link>
            </div>
            <div className="mt-8 grid gap-3 text-sm text-slate-600 sm:grid-cols-3">
              <Proof label="4 类模型" value="图 / 视 / 音 / 文" />
              <Proof label="生成前" value="积分透明" />
              <Proof label="第一阶段" value="Mock 闭环" />
            </div>
          </div>

          <StudioBoard />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-8">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          {quickEntries.map((entry) => (
            <Link
              key={entry.href}
              href={entry.href}
              className="group rounded-lg border border-line bg-white p-4 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-soft"
            >
              <entry.icon className="size-5 text-brand transition group-hover:scale-110" />
              <h2 className="mt-3 font-semibold text-ink">{entry.label}</h2>
              <p className="mt-1 text-sm text-slate-500">{entry.text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-8">
        <div className="grid gap-4 rounded-lg bg-ink p-6 text-white shadow-studio md:grid-cols-3">
          {workflow.map(([title, text], index) => (
            <div key={title} className="border-white/12 rounded-lg border bg-white/[0.04] p-5">
              <span className="grid size-9 place-items-center rounded-lg bg-white text-sm font-semibold text-ink">
                {index + 1}
              </span>
              <h2 className="mt-4 text-lg font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-white/68">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <HomeSection title="热门模型" href="/models">
        {hotModels.map((model) => (
          <ModelCard key={model.id} model={model} />
        ))}
      </HomeSection>

      <HomeSection title="热门模板" href="/templates">
        {hotTemplates.map((template) => (
          <TemplateCard key={template.id} template={template} />
        ))}
      </HomeSection>

      <section className="mx-auto max-w-7xl px-5 pb-14">
        <div className="grid gap-4 rounded-lg border border-line bg-white p-6 md:grid-cols-3">
          <Metric title="模型可见" text="用户明确知道自己使用的是哪个模型，以及每次生成的积分成本。" />
          <Metric title="模板好用" text="场景表单、推荐模型和默认参数降低新手创作门槛。" />
          <Metric title="资产沉淀" text="生成内容保存为项目、素材和历史任务，便于继续编辑和复用。" />
        </div>
      </section>
    </div>
  );
}

function StudioBoard() {
  return (
    <div className="rounded-2xl bg-ink p-3 shadow-studio">
      <div className="ink-grid rounded-xl border border-white/10 bg-graphite p-4">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <span className="size-3 rounded-full bg-coral" />
            <span className="size-3 rounded-full bg-warning" />
            <span className="size-3 rounded-full bg-signal" />
          </div>
          <span className="rounded-lg bg-white/8 px-3 py-1 text-xs font-semibold text-white/70">
            Live Studio
          </span>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_190px]">
          <div className="rounded-xl bg-white p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-500">
              <WandSparkles className="size-4 text-brand" />
              小红书封面模板
            </div>
            <p className="mt-4 text-2xl font-semibold leading-tight text-ink">
              “夏天不脱妆粉底液测评”
            </p>
            <div className="mt-4 grid gap-2">
              {["干净高级", "封面大字：油皮亲测", "预计消耗：8 积分"].map((item) => (
                <div key={item} className="flex items-center gap-2 rounded-lg bg-mist px-3 py-2 text-sm text-slate-600">
                  <CheckCircle2 className="size-4 text-signal" />
                  {item}
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-3">
            <PreviewTile title="封面图" accent="bg-brand" />
            <PreviewTile title="标题文案" accent="bg-coral" />
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {["快速图片生成", "小红书标题", "广告配音"].map((item, index) => (
            <div key={item} className="rounded-lg border border-white/10 bg-white/[0.06] p-3">
              <p className="text-xs text-white/45">模型 {index + 1}</p>
              <p className="mt-1 text-sm font-semibold text-white">{item}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PreviewTile({ title, accent }: { title: string; accent: string }) {
  return (
    <div className="rounded-xl bg-white p-3">
      <div className={`h-24 rounded-lg ${accent}`} />
      <p className="mt-3 text-sm font-semibold text-ink">{title}</p>
    </div>
  );
}

function Proof({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-white p-3">
      <p className="text-xs font-semibold text-slate-400">{label}</p>
      <p className="mt-1 font-semibold text-ink">{value}</p>
    </div>
  );
}

function HomeSection({
  title,
  href,
  children,
}: {
  title: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mx-auto max-w-7xl px-5 py-8">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="text-2xl font-semibold text-ink">{title}</h2>
        <Link href={href} className="text-sm font-semibold text-brand">
          查看全部
        </Link>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{children}</div>
    </section>
  );
}

function Metric({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <CreditCard className="size-5 text-brand" />
      <h3 className="mt-3 text-lg font-semibold text-ink">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
    </div>
  );
}
