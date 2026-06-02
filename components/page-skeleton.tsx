import { Sparkles } from "lucide-react";

function SkeletonBlock({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-2xl bg-white/70 shadow-sm ${className}`} />;
}

export function PageSkeleton() {
  return (
    <section className="mx-auto max-w-[1440px] px-5 pb-16 pt-8 lg:px-10">
      <div className="rounded-[32px] border border-white/80 bg-white/58 p-6 shadow-soft backdrop-blur-2xl">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1 text-sm font-semibold text-violet-500">
          <Sparkles className="size-4" />
          正在准备
        </div>
        <SkeletonBlock className="h-10 max-w-md" />
        <SkeletonBlock className="mt-5 h-5 max-w-2xl" />
        <SkeletonBlock className="mt-3 h-5 max-w-xl" />
      </div>
      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="rounded-[28px] border border-white/80 bg-white/60 p-4 shadow-soft backdrop-blur-2xl">
            <SkeletonBlock className="h-40 w-full" />
            <SkeletonBlock className="mt-4 h-5 w-2/3" />
            <SkeletonBlock className="mt-3 h-4 w-full" />
            <SkeletonBlock className="mt-2 h-4 w-4/5" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function PageHeaderSkeleton() {
  return (
    <section className="mx-auto max-w-[1440px] px-5 pt-8 lg:px-10">
      <div className="rounded-[32px] border border-white/80 bg-white/58 p-6 shadow-soft backdrop-blur-2xl">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1 text-sm font-semibold text-violet-500">
          <Sparkles className="size-4" />
          正在准备
        </div>
        <SkeletonBlock className="h-10 max-w-md" />
        <SkeletonBlock className="mt-5 h-5 max-w-2xl" />
        <SkeletonBlock className="mt-3 h-5 max-w-xl" />
      </div>
    </section>
  );
}

export function CatalogSkeleton() {
  return (
    <section className="mx-auto max-w-[1440px] px-5 pb-16 pt-8 lg:px-10">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <SkeletonBlock key={index} className="h-12 w-32 rounded-full" />
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="rounded-3xl border border-white/80 bg-white/62 p-5 shadow-soft backdrop-blur-2xl">
            <div className="flex items-center gap-3">
              <SkeletonBlock className="size-12 rounded-2xl" />
              <div className="min-w-0 flex-1">
                <SkeletonBlock className="h-5 w-3/4" />
                <SkeletonBlock className="mt-2 h-4 w-1/2" />
              </div>
            </div>
            <SkeletonBlock className="mt-5 h-20 w-full" />
            <div className="mt-5 flex gap-2">
              <SkeletonBlock className="h-8 w-20 rounded-full" />
              <SkeletonBlock className="h-8 w-24 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function CatalogPageSkeleton() {
  return (
    <>
      <PageHeaderSkeleton />
      <CatalogSkeleton />
    </>
  );
}

export function AssetsPageSkeleton() {
  return (
    <>
      <PageHeaderSkeleton />
      <section className="mx-auto grid max-w-7xl gap-5 px-5 py-8 xl:grid-cols-[280px_1fr]">
        <aside className="space-y-4">
          <div className="rounded-lg border border-line bg-white/72 p-4 shadow-sm">
            <SkeletonBlock className="h-5 w-32" />
            <SkeletonBlock className="mt-3 h-4 w-full" />
            <SkeletonBlock className="mt-5 h-10 w-full rounded-lg" />
            <div className="mt-4 grid gap-2">
              {Array.from({ length: 5 }).map((_, index) => (
                <SkeletonBlock key={index} className="h-10 w-full rounded-lg" />
              ))}
            </div>
          </div>
        </aside>
        <div className="min-w-0 space-y-5">
          <div className="rounded-lg border border-line bg-white/72 p-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-3">
              <SkeletonBlock className="h-11 w-36 rounded-lg" />
              <SkeletonBlock className="h-10 w-24 rounded-lg" />
              <SkeletonBlock className="h-10 w-24 rounded-lg" />
              <SkeletonBlock className="ml-auto h-10 w-28 rounded-lg" />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="overflow-hidden rounded-lg border border-line bg-white/72 shadow-sm">
                <SkeletonBlock className="h-44 w-full rounded-none" />
                <div className="p-5">
                  <SkeletonBlock className="h-5 w-2/3" />
                  <SkeletonBlock className="mt-3 h-4 w-1/2" />
                  <SkeletonBlock className="mt-3 h-4 w-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export function ProjectsPageSkeleton() {
  return (
    <>
      <PageHeaderSkeleton />
      <section className="mx-auto max-w-[1440px] px-5 pb-16 pt-8 lg:px-10">
        <div className="mb-8 flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap gap-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <SkeletonBlock key={index} className="h-10 w-28 rounded-full" />
            ))}
          </div>
          <SkeletonBlock className="h-12 min-w-[320px] rounded-2xl" />
        </div>
        <div className="columns-1 gap-6 md:columns-2 xl:columns-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="mb-6 break-inside-avoid overflow-hidden rounded-2xl bg-white/72 shadow-soft">
              <SkeletonBlock className={`${index % 3 === 0 ? "h-[300px]" : "h-[220px]"} w-full rounded-none`} />
              <div className="p-5">
                <SkeletonBlock className="h-5 w-3/4" />
                <SkeletonBlock className="mt-3 h-4 w-1/2" />
                <SkeletonBlock className="mt-3 h-4 w-full" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

export function PricingPageSkeleton() {
  return (
    <>
      <PageHeaderSkeleton />
      <section className="mx-auto grid max-w-7xl gap-4 px-5 py-8 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="rounded-lg border border-line bg-white/72 p-6 shadow-sm">
            <SkeletonBlock className="h-6 w-32" />
            <SkeletonBlock className="mt-5 h-12 w-28" />
            <SkeletonBlock className="mt-5 h-5 w-40" />
            <SkeletonBlock className="mt-5 h-16 w-full" />
            <div className="mt-5 space-y-3">
              <SkeletonBlock className="h-5 w-4/5" />
              <SkeletonBlock className="h-5 w-3/5" />
              <SkeletonBlock className="h-5 w-2/3" />
            </div>
            <SkeletonBlock className="mt-6 h-12 w-full rounded-lg" />
          </div>
        ))}
      </section>
    </>
  );
}

export function ProjectDetailSkeleton() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-8">
      <div className="mb-6 flex items-center justify-between">
        <SkeletonBlock className="h-10 w-28 rounded-full" />
        <SkeletonBlock className="h-10 w-28 rounded-full" />
      </div>
      <div className="rounded-[30px] border border-white/80 bg-white/72 p-8 shadow-soft">
        <SkeletonBlock className="h-7 w-28 rounded-full" />
        <SkeletonBlock className="mt-5 h-12 max-w-2xl" />
        <SkeletonBlock className="mt-5 h-5 max-w-3xl" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-6">
          <SkeletonBlock className="h-[520px] w-full rounded-[28px]" />
          <SkeletonBlock className="h-48 w-full rounded-[28px]" />
        </div>
        <div className="space-y-6">
          <SkeletonBlock className="h-48 w-full rounded-[28px]" />
          <SkeletonBlock className="h-80 w-full rounded-[28px]" />
        </div>
      </div>
    </section>
  );
}

export function WorkspaceSkeleton() {
  return (
    <section className="workspace-stage h-dvh overflow-hidden px-4 py-3 md:px-8">
      <div className="mx-auto flex h-full max-w-[1500px] flex-col overflow-hidden rounded-[30px] border border-white/80 bg-white/78 shadow-[0_28px_90px_rgba(89,94,134,0.13)] backdrop-blur-2xl">
        <div className="shrink-0 border-b border-white/80 px-6 py-4">
          <SkeletonBlock className="h-7 w-44" />
          <SkeletonBlock className="mt-2 h-4 w-72" />
        </div>
        <div className="min-h-0 flex-1 space-y-5 overflow-hidden px-6 py-6">
          <div className="flex gap-3">
            <SkeletonBlock className="size-10 shrink-0 rounded-full" />
            <div className="flex-1">
              <SkeletonBlock className="h-5 w-52" />
              <SkeletonBlock className="mt-3 h-24 w-full max-w-3xl" />
            </div>
          </div>
          <div className="flex justify-end">
            <SkeletonBlock className="h-28 w-3/5 rounded-[24px]" />
          </div>
          <div className="flex gap-3">
            <SkeletonBlock className="size-10 shrink-0 rounded-full" />
            <SkeletonBlock className="h-36 flex-1 rounded-[24px]" />
          </div>
        </div>
        <div className="shrink-0 border-t border-white/80 bg-white/82 p-4">
          <SkeletonBlock className="h-24 w-full rounded-[24px]" />
        </div>
      </div>
    </section>
  );
}

export function ChatTranscriptSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <div className="flex gap-3">
        <SkeletonBlock className="size-10 shrink-0 rounded-full" />
        <div className="flex-1">
          <SkeletonBlock className="h-5 w-48" />
          <SkeletonBlock className="mt-3 h-24 w-full max-w-3xl" />
        </div>
      </div>
      <div className="flex justify-end">
        <SkeletonBlock className="h-24 w-3/5 rounded-[24px]" />
      </div>
      <div className="flex gap-3">
        <SkeletonBlock className="size-10 shrink-0 rounded-full" />
        <SkeletonBlock className="h-32 flex-1 rounded-[24px]" />
      </div>
    </div>
  );
}
