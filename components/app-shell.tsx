"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import {
  Blocks,
  ChevronDown,
  CreditCard,
  FolderKanban,
  FolderOpen,
  Home,
  Library,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sparkles,
  Wand2,
} from "lucide-react";

const navItems = [
  { href: "/", label: "首页", icon: Home },
  { href: "/models", label: "模型", icon: Blocks },
  { href: "/templates", label: "模板", icon: Library },
  { href: "/workspace?mode=IMAGE&model=image-fast", label: "创作", icon: Wand2 },
  { href: "/assets", label: "素材", icon: FolderOpen },
  { href: "/projects", label: "项目", icon: FolderKanban },
  { href: "/pricing", label: "积分", icon: CreditCard },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);
  const [credits, setCredits] = useState<number | null>(null);
  const showTopHeader = pathname === "/" || pathname.startsWith("/login");
  const sidebarWidthClassName = expanded ? "w-[220px] sm:w-[246px]" : "w-[88px] sm:w-[132px]";
  const contentOffsetClassName = expanded ? "ml-[220px] sm:ml-[246px]" : "ml-[88px] sm:ml-[132px]";

  useEffect(() => {
    let ignore = false;
    const savedExpanded = window.localStorage.getItem("agh-sidebar-expanded");
    if (savedExpanded === "true") {
      setExpanded(true);
    }

    async function loadCredits() {
      const response = await fetch("/api/credits");
      const data = await response.json();

      if (!ignore && response.ok && data.user) {
        setCredits(data.user.credits);
      }
    }

    loadCredits().catch(() => undefined);

    return () => {
      ignore = true;
    };
  }, []);

  function toggleSidebar() {
    setExpanded((value) => {
      const next = !value;
      window.localStorage.setItem("agh-sidebar-expanded", String(next));
      return next;
    });
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <div className="soft-blob" />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-white/70 bg-white/45 px-3 py-6 shadow-[20px_0_80px_rgba(89,94,134,0.08)] backdrop-blur-2xl transition-[width,padding] duration-300 ease-out sm:px-5 ${sidebarWidthClassName}`}
      >
        <div className={`mb-7 flex items-center ${expanded ? "justify-between" : "justify-center"}`}>
          <Link href="/" className="flex min-w-0 items-center gap-3" title="首页">
            <span className={`relative shrink-0 place-items-center rounded-full bg-gradient-to-br from-white via-violet-100 to-indigo-200 shadow-soft ${expanded ? "grid size-12" : "hidden sm:grid sm:size-12"}`}>
              <span className="absolute inset-2 rounded-full bg-gradient-to-br from-violet-400 via-indigo-400 to-fuchsia-300 opacity-90" />
              <Sparkles className="relative size-5 text-white" />
            </span>
            <span
              className={`overflow-hidden whitespace-nowrap text-base font-semibold text-ink transition-all duration-300 ${
                expanded ? "max-w-36 opacity-100" : "max-w-0 opacity-0"
              }`}
            >
              AI Generation Hub
            </span>
          </Link>
          <button
            type="button"
            title={expanded ? "收起侧栏" : "展开侧栏"}
            onClick={toggleSidebar}
            className={`grid size-10 shrink-0 place-items-center rounded-2xl border border-white/80 bg-white/72 text-slate-500 shadow-soft transition hover:text-violet-600 ${
              expanded ? "" : "sm:absolute sm:right-3 sm:top-6"
            }`}
          >
            {expanded ? <PanelLeftClose className="size-5" /> : <PanelLeftOpen className="size-5" />}
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-3">
          {navItems.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href.split("?")[0]));
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={`group flex h-12 min-w-0 items-center gap-3 rounded-2xl px-3 transition ${
                  active ? "bg-violet-100 text-brand shadow-soft" : "text-slate-700 hover:bg-white/80 hover:text-brand"
                } ${expanded ? "justify-start" : "justify-center"}`}
              >
                <item.icon className="size-5 shrink-0" />
                <span
                  className={`overflow-hidden whitespace-nowrap text-sm font-semibold transition-all duration-300 ${
                    expanded ? "max-w-32 opacity-100" : "max-w-0 opacity-0"
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 space-y-3">
          <Link
            href="/pricing"
            title="剩余积分"
            className={`flex min-w-0 items-center gap-3 rounded-3xl border border-white/80 bg-white/72 p-3 shadow-soft transition hover:bg-white ${
              expanded ? "justify-start" : "justify-center"
            }`}
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-200 to-indigo-200">
              <Sparkles className="size-4 text-violet-700" />
            </span>
            <span className={`min-w-0 overflow-hidden transition-all duration-300 ${expanded ? "max-w-32 opacity-100" : "max-w-0 opacity-0"}`}>
              <span className="block text-xs font-semibold text-slate-400">剩余积分</span>
              <span className="block truncate text-lg font-semibold leading-5 text-ink">{credits === null ? "..." : credits.toLocaleString("zh-CN")}</span>
            </span>
            <span className={`grid size-7 shrink-0 place-items-center rounded-xl bg-violet-600 text-white transition ${expanded ? "opacity-100" : "hidden opacity-0"}`}>
              <Plus className="size-4" />
            </span>
          </Link>
          <button
            type="button"
            title="用户菜单"
            className={`flex w-full min-w-0 items-center gap-3 rounded-3xl border border-white/70 bg-white/52 p-3 text-left shadow-soft transition hover:bg-white ${
              expanded ? "justify-start" : "justify-center"
            }`}
          >
            <span className="size-10 shrink-0 rounded-full bg-gradient-to-br from-slate-900 via-indigo-900 to-rose-200 shadow-soft" />
            <span className={`min-w-0 overflow-hidden transition-all duration-300 ${expanded ? "max-w-32 opacity-100" : "max-w-0 opacity-0"}`}>
              <span className="block truncate text-sm font-semibold text-ink">Aurorina</span>
              <span className="block truncate text-xs font-semibold text-slate-400">个人工作台</span>
            </span>
            <ChevronDown className={`size-4 shrink-0 text-slate-500 transition ${expanded ? "opacity-100" : "hidden opacity-0"}`} />
          </button>
        </div>
      </aside>

      {showTopHeader ? (
        <header className={`sticky top-0 z-30 border-b border-white/40 bg-white/35 backdrop-blur-2xl transition-[margin] duration-300 ${contentOffsetClassName}`}>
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
              <span className="ml-auto rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-500">⌘K</span>
            </div>

            <div className="flex items-center gap-4">
              <Link
                href="/pricing"
                className="hidden items-center gap-3 rounded-2xl border border-line bg-white/72 px-4 py-3 shadow-soft sm:flex"
              >
                <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-violet-200 to-indigo-200">
                  <Sparkles className="size-4 text-violet-700" />
                </span>
                <span>
                  <span className="block text-xs font-semibold text-slate-400">剩余积分</span>
                  <span className="block text-xl font-semibold leading-5 text-ink">{credits === null ? "..." : credits.toLocaleString("zh-CN")}</span>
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
      ) : null}

      <main className={`relative z-10 transition-[margin] duration-300 ${contentOffsetClassName}`}>{children}</main>
    </div>
  );
}
