import { PageHeader } from "@/components/page-header";
import { TemplateCenter } from "@/components/template-center";
import { listTemplates } from "@/lib/templates";

export default async function TemplatesPage() {
  const templates = await listTemplates();

  return (
    <>
      <PageHeader
        title="模板中心"
        description="模板是 Prompt Engineering Workflow Template：把用户不会写的专业提示词封装成简单表单，自动拼接 prompt、选择模型和参数，再生成结果。"
      />
      <TemplateCenter templates={templates} />
    </>
  );
}
