"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Sparkles } from "lucide-react";

export function CreditBadge() {
  const [credits, setCredits] = useState<number | null>(null);

  useEffect(() => {
    let ignore = false;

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

  return (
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
  );
}
