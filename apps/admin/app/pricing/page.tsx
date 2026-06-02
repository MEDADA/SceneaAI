import { PricingManagement } from "@/components/pricing-management";
import { listAdminPricingPackages } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  const packages = await listAdminPricingPackages();

  return <PricingManagement packages={packages} />;
}
