import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, FileText, ImageIcon, Mic2, Play, Sparkles, Video, Wand2 } from "lucide-react";
import { ImagePreview } from "@/components/image-preview";
import { ProjectDetailActions } from "@/components/project-detail-actions";
import { DEMO_USER_ID, getOrCreateDemoUser } from "@/lib/credits";
import { getProjectById } from "@/lib/projects";

type ProjectDetailPageProps = {
  params: Promise<{ id: string }>;
};

const labelByType: Record<string, string> = {
  IMAGE: "图片作品",
  VIDEO: "视频作品",
  VOICE: "语音作品",
  TEXT: "文字作品",
};

const sceneByType: Record<string, string> = {
  IMAGE: "art-portrait",
  VIDEO: "art-house",
  VOICE: "art-wave",
  TEXT: "bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-700",
};

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function getOutputText(output: unknown) {
  const data = asRecord(output);
  return String(data.outputText || data.body || "");
}

function getOutputUrl(output: unknown) {
  const data = asRecord(output);
  return String(data.outputUrl || "");
}

function getPrompt(input: unknown) {
  const data = asRecord(input);
  return String(data.prompt || "");
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  await getOrCreateDemoUser();
  const { id } = await params;
  const project = await getProjectById(id, DEMO_USER_ID);

  if (!project) {
    notFound();
  }

  const type = project.type || "TEXT";
  const primaryTask = project.tasks[0];
  const outputText = getOutputText(primaryTask?.output);
  const outputUrl = getOutputUrl(primaryTask?.output);
  const prompt = getPrompt(primaryTask?.input);
  const creditTotal = project.tasks.reduce((sum, task) => sum + task.creditsCost, 0);

  return (
    <section className="mx-auto max-w-7xl px-5 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link href="/projects" className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm">
          <ArrowLeft className="size-4" />
          返回项目
        </Link>
        <Link href="/workspace" className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white shadow-sm">
          <Wand2 className="size-4" />
          继续创作
        </Link>
      </div>

      <header className="rounded-[30px] border border-white/80 bg-white/76 p-6 shadow-soft backdrop-blur-2xl md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1 text-sm font-semibold text-violet-600">
              <Sparkles className="size-4" />
              {labelByType[type] || "项目"}
            </div>
            <h1 className="max-w-3xl text-3xl font-semibold text-ink md:text-5xl">{project.title}</h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600">{project.description || "这个项目保存了一次 AI 生成结果，可用于回看、下载和继续创作。"}</p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <Metric label="任务" value={String(project.tasks.length)} />
            <Metric label="素材" value={String(project.assets.length)} />
            <Metric label="积分" value={String(creditTotal)} />
          </div>
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <main className="space-y-6">
          <section className="overflow-hidden rounded-[28px] border border-white/80 bg-white/76 shadow-soft">
            <div className="border-b border-line px-6 py-4">
              <h2 className="text-lg font-semibold text-ink">生成结果</h2>
            </div>
            <ResultPreview type={type} outputText={outputText} outputUrl={outputUrl} fallback={project.description || ""} />
          </section>

          <section className="rounded-[28px] border border-white/80 bg-white/76 p-6 shadow-soft">
            <h2 className="text-lg font-semibold text-ink">生成输入</h2>
            <div className="mt-4 rounded-2xl bg-slate-950 p-5 text-sm leading-7 text-white/82">
              <pre className="whitespace-pre-wrap">{prompt || "暂无记录的提示词。"}</pre>
            </div>
          </section>

          <section className="rounded-[28px] border border-white/80 bg-white/76 p-6 shadow-soft">
            <h2 className="text-lg font-semibold text-ink">关联素材</h2>
            {project.assets.length ? (
              <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {project.assets.map((asset) => (
                  <article key={asset.id} className="overflow-hidden rounded-2xl border border-line bg-white">
                    <div className={`grid h-32 place-items-center ${sceneByType[asset.type] || sceneByType.TEXT}`}>
                      {asset.type === "IMAGE" && asset.url.startsWith("/uploads/") ? (
                        <ImagePreview src={asset.url} alt={asset.name || "素材"} title={asset.name || "素材预览"} className="h-full w-full rounded-none" roundedClassName="rounded-none" />
                      ) : asset.type === "VIDEO" ? (
                        <Video className="size-8 text-white" />
                      ) : asset.type === "AUDIO" || asset.type === "VOICE" ? (
                        <Mic2 className="size-8 text-white" />
                      ) : (
                        <ImageIcon className="size-8 text-white" />
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="line-clamp-1 text-sm font-semibold text-ink">{asset.name || asset.task?.model.name || "生成素材"}</h3>
                      <p className="mt-1 text-xs text-slate-500">{asset.source === "UPLOADED" ? "输入素材" : "生成结果"}</p>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">暂无关联素材。</p>
            )}
          </section>
        </main>

        <aside className="space-y-6">
          <section className="rounded-[28px] border border-white/80 bg-white/76 p-6 shadow-soft">
            <h2 className="text-lg font-semibold text-ink">操作</h2>
            <ProjectDetailActions text={outputText || project.description || ""} downloadUrl={outputUrl} filename={project.title} />
          </section>

          <section className="rounded-[28px] border border-white/80 bg-white/76 p-6 shadow-soft">
            <h2 className="text-lg font-semibold text-ink">生成任务</h2>
            <div className="mt-4 space-y-3">
              {project.tasks.map((task) => (
                <article key={task.id} className="rounded-2xl border border-line bg-white p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-ink">{task.model.name}</span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-600">{task.status}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">{task.createdAt.toLocaleString("zh-CN")}</p>
                  <p className="mt-1 text-xs text-slate-500">消耗 {task.creditsCost} 积分</p>
                </article>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white/80 px-5 py-4 shadow-sm">
      <div className="text-2xl font-semibold text-ink">{value}</div>
      <div className="mt-1 text-xs font-semibold text-slate-500">{label}</div>
    </div>
  );
}

function ResultPreview({
  type,
  outputText,
  outputUrl,
  fallback,
}: {
  type: string;
  outputText: string;
  outputUrl: string;
  fallback: string;
}) {
  if (type === "TEXT") {
    return (
      <div className="bg-slate-950 p-6 text-white">
        <pre className="min-h-[360px] whitespace-pre-wrap text-sm leading-7 text-white/82">{outputText || fallback || "暂无文本结果。"}</pre>
      </div>
    );
  }

  if (type === "VIDEO") {
    return (
      <div className="grid min-h-[420px] place-items-center bg-slate-950">
        {outputUrl.startsWith("/uploads/") ? (
          <video src={outputUrl} controls className="max-h-[520px] w-full bg-black" />
        ) : (
          <div className="text-center text-white/80">
            <Play className="mx-auto mb-4 size-16" />
            <p className="max-w-xl text-sm leading-7">{outputText || fallback || "视频结果已保存。"}</p>
          </div>
        )}
      </div>
    );
  }

  if (type === "VOICE") {
    return (
      <div className="p-6">
        <div className="art-wave h-56 rounded-3xl" />
        <p className="mt-4 text-sm leading-7 text-slate-600">{outputText || fallback || "语音结果已保存。"}</p>
      </div>
    );
  }

  return (
    <div className="grid min-h-[420px] place-items-center bg-slate-100">
      {outputUrl.startsWith("/uploads/") ? (
        <ImagePreview src={outputUrl} alt="生成结果" title="生成结果" fit="contain" className="h-full max-h-[560px] w-full rounded-none" roundedClassName="rounded-none" />
      ) : (
        <div className="text-center text-slate-600">
          <ImageIcon className="mx-auto mb-4 size-16" />
          <p className="max-w-xl text-sm leading-7">{outputText || fallback || "图片结果已保存。"}</p>
        </div>
      )}
    </div>
  );
}
