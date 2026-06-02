"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function PricingPurchaseButton({
  packageId,
  disabled,
}: {
  packageId: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function createOrder() {
    if (disabled || loading) return;
    setLoading(true);
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ packageId }),
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.order?.id) {
      setLoading(false);
      window.alert(data.error || "订单创建失败，请稍后重试。");
      return;
    }

    router.push(`/orders/${data.order.id}`);
  }

  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={createOrder}
      className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-ink px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
    >
      {disabled ? "当前方案无需购买" : loading ? "正在创建订单..." : "立即购买"}
    </button>
  );
}
