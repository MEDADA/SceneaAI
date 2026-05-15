"use client";

import { useEffect, useState } from "react";

type Transaction = {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
  user: {
    name: string | null;
    email: string | null;
    credits: number;
  };
  task?: {
    id: string;
    status: string;
    modelId: string;
    creditsCost: number;
  } | null;
};

export function AdminCreditLedger() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTransactions() {
      const response = await fetch("/api/admin/credit-transactions");
      const data = await response.json();
      setTransactions(data.transactions ?? []);
      setLoading(false);
    }

    loadTransactions().catch(() => setLoading(false));
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-5 pb-12">
      <div className="rounded-2xl border border-line bg-white/78 p-5 shadow-soft">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-ink">用户积分流水</h2>
            <p className="mt-1 text-sm text-slate-500">展示生成扣费、失败退款、充值和后台调整记录。</p>
          </div>
          <span className="rounded-full bg-violet-100 px-4 py-2 text-sm font-semibold text-brand">
            {transactions.length} 条
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-slate-500">
                <th className="py-3 pr-4 font-semibold">时间</th>
                <th className="py-3 pr-4 font-semibold">用户</th>
                <th className="py-3 pr-4 font-semibold">类型</th>
                <th className="py-3 pr-4 font-semibold">变动</th>
                <th className="py-3 pr-4 font-semibold">余额</th>
                <th className="py-3 pr-4 font-semibold">原因</th>
                <th className="py-3 pr-4 font-semibold">任务</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td className="py-6 text-slate-500" colSpan={7}>
                    正在加载积分流水...
                  </td>
                </tr>
              ) : null}
              {!loading && transactions.length === 0 ? (
                <tr>
                  <td className="py-6 text-slate-500" colSpan={7}>
                    暂无积分流水。请先在工作台发起一次生成。
                  </td>
                </tr>
              ) : null}
              {transactions.map((tx) => (
                <tr key={tx.id} className="border-b border-line/70">
                  <td className="py-4 pr-4 text-slate-500">{new Date(tx.createdAt).toLocaleString()}</td>
                  <td className="py-4 pr-4">
                    <div className="font-semibold text-ink">{tx.user.name ?? "未命名用户"}</div>
                    <div className="text-xs text-slate-400">{tx.user.email}</div>
                  </td>
                  <td className="py-4 pr-4">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                      {tx.type}
                    </span>
                  </td>
                  <td className={`py-4 pr-4 font-semibold ${tx.amount >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                    {tx.amount >= 0 ? "+" : ""}
                    {tx.amount}
                  </td>
                  <td className="py-4 pr-4 font-semibold text-ink">{tx.balanceAfter}</td>
                  <td className="py-4 pr-4 text-slate-600">{tx.reason}</td>
                  <td className="py-4 pr-4 text-slate-500">{tx.task ? `${tx.task.modelId} · ${tx.task.status}` : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
