import { ModelMarket } from "@/components/model-market";
import { PageHeader } from "@/components/page-header";
import { listModels } from "@/lib/models";

export default async function ModelsPage() {
  const models = await listModels();

  return (
    <>
      <PageHeader
        title="模型广场"
        description="模型广场是厂商模型市场，只展示真实或待接入的模型能力、厂商、价格、速度和质量。小红书、抖音、电商、广告等业务场景归入模板中心。"
      />
      <ModelMarket models={models} />
    </>
  );
}
