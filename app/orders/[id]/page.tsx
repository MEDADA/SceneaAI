import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock3, CreditCard, ReceiptText } from "lucide-react";
import { MockPaymentButton } from "@/components/mock-payment-button";
import { PageHeader } from "@/components/page-header";
import { DEMO_USER_ID, getOrCreateDemoUser } from "@/lib/credits";
import { prisma } from "@/lib/prisma";
import { expirePendingCreditOrders } from "@ai-generation-hub/database/orders";

type Props = { params: Promise<{ id: string }> };

function formatMoney(cents: number) {
  return `¥${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

function statusLabel(status: string) {
  if (status === "FULFILLED") return "已到账";
  if (status === "CANCELLED") return "已取消";
  if (status === "EXPIRED") return "已失效";
  if (status === "PAID") return "已支付";
  return "待支付";
}

function statusClassName(status: string) {
  if (status === "FULFILLED") return "bg-emerald-50 text-emerald-700";
  if (status === "CANCELLED" || status === "EXPIRED") return "bg-slate-100 text-slate-500";
  return "bg-amber-50 text-amber-700";
}

export default async function CreditOrderPage({ params }: Props) {
  const { id } = await params;
  await getOrCreateDemoUser();
  await expirePendingCreditOrders({ orderId: id, userId: DEMO_USER_ID });
  const order = await prisma.creditOrder.findFirst({
    where: { id, userId: DEMO_USER_ID },
  });
  if (!order) notFound();

  const fulfilled = Boolean(order.fulfilledAt);
  return (
    <>
      <PageHeader title="积分订单" description="核对套餐与积分明细。当前为开发环境，真实支付渠道将在后续接入。" />
      <main className="mx-auto grid max-w-5xl gap-5 px-5 py-8 lg:grid-cols-[1fr_320px]">
        <section className="rounded-lg border border-line bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
            <div>
              <p className="text-xs font-semibold text-slate-400">订单编号</p>
              <h1 className="mt-2 font-mono text-sm font-semibold text-ink">{order.id}</h1>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClassName(order.status)}`}>
              {statusLabel(order.status)}
            </span>
          </div>

          <div className="grid gap-4 py-6 sm:grid-cols-3">
            <OrderMetric icon={ReceiptText} label="套餐" value={order.packageName} />
            <OrderMetric icon={CreditCard} label="支付金额" value={formatMoney(order.amountCents)} />
            <OrderMetric icon={CheckCircle2} label="到账积分" value={`${order.totalCredits} 积分`} />
          </div>

          <dl className="grid gap-3 rounded-lg bg-slate-50 p-5 text-sm text-slate-600">
            <OrderRow label="基础积分" value={`${order.baseCredits}`} />
            <OrderRow label="赠送积分" value={`${order.bonusCredits}`} />
            <OrderRow label="支付方式" value={order.paymentProvider === "MOCK" ? "本地模拟支付" : order.paymentProvider} />
            <OrderRow label="创建时间" value={order.createdAt.toLocaleString("zh-CN")} />
            <OrderRow label="支付有效期" value={order.expiresAt.toLocaleString("zh-CN")} />
            <OrderRow label="到账时间" value={order.fulfilledAt?.toLocaleString("zh-CN") || "-"} />
          </dl>
        </section>

        <aside className="rounded-lg border border-line bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Clock3 className="size-4 text-brand" />
            开发环境支付
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            当前按钮仅用于验证订单、到账和积分流水。正式上线前会替换为真实支付渠道回调。
          </p>
          <div className="mt-5">
            <MockPaymentButton orderId={order.id} disabled={fulfilled || order.status === "CANCELLED" || order.status === "EXPIRED"} />
          </div>
          <Link href="/pricing" className="mt-4 inline-flex text-sm font-semibold text-brand">
            返回套餐价格
          </Link>
        </aside>
      </main>
    </>
  );
}

function OrderMetric({ icon: Icon, label, value }: { icon: typeof ReceiptText; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line p-4">
      <Icon className="size-5 text-brand" />
      <p className="mt-3 text-xs font-semibold text-slate-400">{label}</p>
      <p className="mt-1 text-base font-semibold text-ink">{value}</p>
    </div>
  );
}

function OrderRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt>{label}</dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  );
}
