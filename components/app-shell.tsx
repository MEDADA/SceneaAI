import Link from "next/link";
import {
  Blocks,
  ChevronDown,
  CreditCard,
  FileText,
  FolderKanban,
  Home,
  ImageIcon,
  LayoutDashboard,
  Library,
  Mic2,
  Plus,
  Search,
  Sparkles,
  Video,
} from "lucide-react";

const navItems = [
  { href: "/", label: "首页", icon: Home },
  { href: "/models", label: "模型", icon: Blocks },
  { href: "/templates", label: "模板", icon: Library },
  { href: "/workspace?model=image-fast", label: "图片", icon: ImageIcon },
  { href: "/workspace?model=video-product", label: "视频", icon: Video },
  { href: "/workspace?model=voice-ad", label: "语音", icon: Mic2 },
  { href: "/workspace?model=text-xhs-title", label: "文字", icon: FileText },
  { href: "/projects", label: "项目", icon: FolderKanban },
  { href: "/pricing", label: "积分", icon: CreditCard },
  { href: "/admin", label: "后台", icon: LayoutDashboard },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <div className="soft-blob" />
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[132px] flex-col items-center border-r border-white/70 bg-white/45 py-9 backdrop-blur-2xl lg:flex">
        <Link href="/" className="mb-24 flex flex-col items-center gap-3">
          <span className="relative grid size-12 place-items-center rounded-full bg-gradient-to-br from-white via-violet-100 to-indigo-200 shadow-soft">
            <span className="absolute inset-2 rounded-full bg-gradient-to-br from-violet-400 via-indigo-400 to-fuchsia-300 opacity-90" />
            <Sparkles className="relative size-5 text-white" />
          </span>
        </Link>
        <nav className="flex flex-1 flex-col items-center gap-5">
          {navItems.slice(0, 7).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              className="grid size-14 place-items-center rounded-2xl text-slate-700 transition hover:bg-violet-100 hover:text-brand"
            >
              <item.icon className="size-6" />
            </Link>
          ))}
        </nav>
        <Link
          href="/projects"
          className="grid size-12 place-items-center rounded-full bg-gradient-to-br from-white to-rose-100 shadow-soft"
          title="我的作品"
        >
          <FolderKanban className="size-5 text-slate-700" />
        </Link>
      </aside>

      <header className="sticky top-0 z-30 border-b border-white/40 bg-white/35 backdrop-blur-2xl lg:ml-[132px]">
        <div className="mx-auto flex max-w-[1580px] items-center justify-between gap-5 px-5 py-7 lg:px-10">
          <Link href="/" className="flex min-w-52 items-center gap-3">
            <span className="relative grid size-10 place-items-center rounded-full bg-gradient-to-br from-white via-violet-100 to-indigo-200 shadow-soft">
              <span className="absolute inset-2 rounded-full bg-gradient-to-br from-violet-400 via-indigo-400 to-fuchsia-300 opacity-90" />
              <Sparkles className="relative size-4 text-white" />
            </span>
            <span className="text-lg font-semibold text-ink">AI Generation Hub</span>
          </Link>

          <div className="hidden w-full max-w-[420px] items-center gap-3 rounded-2xl border border-line bg-white/75 px-4 py-3 text-sm text-slate-400 shadow-soft md:flex">
            <Search className="size-5 text-slate-500" />
            搜索模型、模板，或输入你想创作的内容...
            <span className="ml-auto rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-500">⌘ K</span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/pricing"
              className="hidden items-center gap-3 rounded-2xl border border-line bg-white/72 px-4 py-3 shadow-soft sm:flex"
            >
              <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-violet-200 to-indigo-200">
                💎
              </span>
              <span>
                <span className="block text-xs font-semibold text-slate-400">剩余积分</span>
                <span className="block text-xl font-semibold leading-5 text-ink">1,256</span>
              </span>
              <span className="grid size-7 place-items-center rounded-lg bg-violet-600 text-white">
                <Plus className="size-4" />
              </span>
            </Link>
            <button className="flex items-center gap-2 rounded-full">
              <span className="size-12 rounded-full bg-gradient-to-br from-slate-900 via-indigo-900 to-rose-200 shadow-soft" />
              <ChevronDown className="size-4 text-slate-700" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 lg:ml-[132px]">{children}</main>
    </div>
  );
}
