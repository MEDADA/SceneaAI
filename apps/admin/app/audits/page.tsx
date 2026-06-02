import { AuditLog } from "@/components/audit-log";
import { getAdminAuditLogs } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminAuditsPage() {
  const logs = await getAdminAuditLogs();
  return <AuditLog logs={logs} />;
}
