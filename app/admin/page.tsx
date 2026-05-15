import { Blocks, Library, ReceiptText, Users, type LucideIcon } from "lucide-react";
import { AdminCreditLedger } from "@/components/admin-credit-ledger";
import { PageHeader } from "@/components/page-header";

const modules: Array<{ title: string; text: string; icon: LucideIcon }> = [
  { title: "模型管理", text: "维护模型价格、状态、标签和 provider", icon: Blocks },
  { title: "模板管理", text: "维护模板表单、推荐模型和示例结果", icon: Library },
  { title: "用户积分", text: "查看用户余额并手动调整积分", icon: Users },
  { title: "任务流水", text: "查看生成任务和积分交易记录", icon: ReceiptText },
];

export default function AdminPage() {
  return (
    <>
      <PageHeader
        title="简单后台"
        description="MVP 后台先覆盖模型、模板、用户积分和任务流水的管理入口，后续接入权限和数据库。"
      />
      <section className="mx-auto grid max-w-7xl gap-4 px-5 py-8 md:grid-cols-2 xl:grid-cols-4">
        {modules.map((module) => (
          <article key={module.title} className="rounded-lg border border-line bg-white p-5 shadow-sm">
            <module.icon className="size-6 text-brand" />
            <h2 className="mt-4 text-lg font-semibold text-ink">{module.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{module.text}</p>
          </article>
        ))}
      </section>
      <AdminCreditLedger />
    </>
  );
}
