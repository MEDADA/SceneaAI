import { OrderManagement } from "@/components/order-management";
import { getAdminOrders } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const orders = await getAdminOrders();
  return <OrderManagement orders={orders} />;
}
