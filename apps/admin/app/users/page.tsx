import { UserManagement } from "@/components/user-management";
import { getAdminUsers } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const users = await getAdminUsers();
  return <UserManagement users={users} />;
}
