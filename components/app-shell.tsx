import Link from "next/link";
import {
  Blocks,
  CreditCard,
  FolderKanban,
  ImageIcon,
  LayoutDashboard,
  Library,
  Search,
  Sparkles,
} from "lucide-react";

const navItems = [
  { href: "/models", label: "模型广场", icon: Blocks },
  { href: "/templates", label: "模板中心", icon: Library },
  { href: "/workspace", label: "创作工作台", icon: Sparkles },
  { href: "/projects", label: "我的项目", icon: FolderKanban },
  { href: "/assets", label: "素材库", icon: ImageIcon },
  { href: "/pricing", label: "会员积分", icon: CreditCard },
  { href: "/admin", label: "后台", icon: LayoutDashboard },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line bg-white/92 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-ink text-white shadow-studio">
              <Sparkles className="size-5" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-base font-semibold text-ink">Creator Hub</span>
              <span className="text-xs text-slate-500">多模型 AI 创作工作台</span>
            </span>
          </Link>
          <div className="hidden min-w-[280px] max-w-sm flex-1 items-center gap-2 rounded-xl border border-line bg-mist px-3 py-2 text-sm text-slate-500 lg:flex">
            <Search className="size-4" />
            搜索模型、模板或创作场景
          </div>
          <nav className="hidden items-center gap-1 xl:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-ink"
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            ))}
          </nav>
          <Link
            href="/workspace"
            className="inline-flex items-center justify-center rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white shadow-soft transition hover:bg-graphite"
          >
            开始创作
          </Link>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
