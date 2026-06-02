import { getAdminModels } from "@/lib/admin-data";
import { ModelManagement } from "@/components/model-management";

export const dynamic = "force-dynamic";

export default async function AdminModelsPage() {
  const { models, pricingFloorCentsPerCredit } = await getAdminModels();

  return <ModelManagement models={models} pricingFloorCentsPerCredit={pricingFloorCentsPerCredit} />;
}
