import { TemplateManagement } from "@/components/template-management";
import { getAdminTemplates } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminTemplatesPage() {
  const templates = await getAdminTemplates();

  return <TemplateManagement templates={templates} />;
}
