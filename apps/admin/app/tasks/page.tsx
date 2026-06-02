import { TaskMonitor } from "@/components/task-monitor";
import { getAdminTasks } from "@/lib/admin-data";

export default async function AdminTasksPage() {
  const tasks = await getAdminTasks();

  return <TaskMonitor tasks={tasks} />;
}
