import { Suspense } from "react";
import { WorkspaceSkeleton } from "@/components/page-skeleton";
import { WorkspaceClient } from "@/components/workspace-client";
import { listModels } from "@/lib/models";

export default async function WorkspacePage() {
  const models = await listModels();

  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <WorkspaceClient models={models} />
    </Suspense>
  );
}
