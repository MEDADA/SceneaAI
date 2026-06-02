"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function MockPaymentButton({ orderId, disabled }: { orderId: string; disabled?: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function mockPay() {
    if (disabled || loading) return;
    setLoading(true);
    setMessage("");
    const response = await fetch(`/api/orders/${orderId}/mock-pay`, { method: "POST" });
    const data = await response.json().catch(() => ({}));
    setLoading(false);

    if (!response.ok || !data.ok) {
      setMessage(data.error || "模拟支付失败，请稍后重试。");
      return;
    }

    setMessage(data.fulfilled ? `支付完成，已到账 ${data.order.totalCredits} 积分。` : "订单已经到账，无需重复支付。");
    router.refresh();
  }

  return (
    <div>
      <button
        type="button"
        disabled={disabled || loading}
        onClick={mockPay}
        className="inline-flex w-full items-center justify-center rounded-lg bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
      >
        {disabled ? "订单已处理" : loading ? "正在模拟支付..." : "本地模拟支付"}
      </button>
      {message ? <p className="mt-3 text-sm font-semibold text-slate-600">{message}</p> : null}
    </div>
  );
}
