import { AdminDashboard, type AdminDashboardData } from "@/components/admin-dashboard";
import { getAdminOverview } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const { stats, recentTasks, recentTransactions } = await getAdminOverview();

  const data: AdminDashboardData = {
    stats,
    recentTasks: recentTasks.map((task) => ({
      id: task.id,
      createdAt: task.createdAt.toISOString(),
      userName: task.user.name ?? task.user.email ?? "未命名用户",
      modelName: task.model.name,
      modelType: task.model.type,
      provider: task.model.provider,
      status: task.status,
      creditsCost: task.creditsCost,
    })),
    recentTransactions: recentTransactions.map((tx) => ({
      id: tx.id,
      createdAt: tx.createdAt.toISOString(),
      userName: tx.user.name ?? tx.user.email ?? "未命名用户",
      amount: tx.amount,
      balanceAfter: tx.balanceAfter,
      reason: tx.reason,
      taskStatus: tx.task?.status ?? null,
      taskModelId: tx.task?.modelId ?? null,
    })),
  };

  return <AdminDashboard data={data} />;
}
