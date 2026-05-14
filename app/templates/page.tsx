import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { TemplateCenter } from "@/components/template-center";

export default function TemplatesPage() {
  return (
    <>
      <PageHeader
        title="模板中心"
        description="模板不是静态素材，而是场景表单、推荐模型、默认参数、示例结果和一键生成的组合。"
      />
      <Suspense fallback={null}>
        <TemplateCenter />
      </Suspense>
    </>
  );
}
