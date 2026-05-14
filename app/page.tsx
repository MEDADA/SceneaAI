import Link from "next/link";
import {
  ArrowRight,
  Blocks,
  CreditCard,
  FileText,
  ImageIcon,
  Mic2,
  PlaySquare,
  Sparkles,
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

export default function HomePage() {
  const hotModels = mockModels.filter((model) => model.isHot).slice(0, 3);
  const hotTemplates = mockTemplates.slice(0, 3);

  return (
    <div className="bg-mist">
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <h1 className="max-w-4xl text-5xl font-semibold leading-tight tracking-normal text-ink md:text-7xl">
              选模型，套模板，一键出作品
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              聚合图片、视频、语音、文字 AI 模型，为创作者、设计师、商家和运营人员提供完整创作工作流。
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/workspace"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-[#3548f0]"
              >
                开始创作
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/templates"
                className="inline-flex items-center justify-center rounded-lg border border-line bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-slate-50"
              >
                浏览模板
              </Link>
            </div>
          </div>

          <div className="rounded-lg border border-line bg-mist p-4 shadow-soft">
            <div className="rounded-lg bg-white p-4">
              <div className="flex items-center justify-between border-b border-line pb-4">
                <div>
                  <p className="text-sm font-semibold text-brand">创作工作台预览</p>
                  <h2 className="mt-1 text-xl font-semibold text-ink">小红书封面生成</h2>
                </div>
                <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-600">
                  8 积分
                </span>
              </div>
              <div className="mt-4 grid gap-3">
                {["选择模板", "填写主题与风格", "查看预计积分", "生成并保存项目"].map((item, index) => (
                  <div key={item} className="flex items-center gap-3 rounded-lg bg-mist p-3">
                    <span className="grid size-8 place-items-center rounded-lg bg-ink text-sm font-semibold text-white">
                      {index + 1}
                    </span>
                    <span className="text-sm font-semibold text-slate-700">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-8">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          {quickEntries.map((entry) => (
            <Link
              key={entry.href}
              href={entry.href}
              className="rounded-lg border border-line bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-soft"
            >
              <entry.icon className="size-5 text-brand" />
              <h2 className="mt-3 font-semibold text-ink">{entry.label}</h2>
              <p className="mt-1 text-sm text-slate-500">{entry.text}</p>
            </Link>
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
          <Metric title="模板好用" text="通过场景表单、推荐模型和默认参数降低新手创作门槛。" />
          <Metric title="资产沉淀" text="生成内容保存为项目、素材和历史任务，便于继续编辑和复用。" />
        </div>
      </section>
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
