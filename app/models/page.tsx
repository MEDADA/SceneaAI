import { Suspense } from "react";
import { ModelMarket } from "@/components/model-market";
import { PageHeader } from "@/components/page-header";

export default function ModelsPage() {
  return (
    <>
      <PageHeader
        title="模型广场"
        description="按图片、视频、语音、文字四类模型浏览能力、价格、质量等级和适用场景。专业用户可以直接选择模型进入创作。"
      />
      <Suspense fallback={null}>
        <ModelMarket />
      </Suspense>
    </>
  );
}
