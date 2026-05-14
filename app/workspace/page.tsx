import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { WorkspaceClient } from "@/components/workspace-client";

export default function WorkspacePage() {
  return (
    <>
      <PageHeader
        title="创作工作台"
        description="在同一个工作台里选择模型、套用模板、填写内容、查看积分预估，并生成可保存的 mock 结果。"
      />
      <Suspense fallback={null}>
        <WorkspaceClient />
      </Suspense>
    </>
  );
}
