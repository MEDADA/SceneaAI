import { AssetLibraryClient } from "@/components/asset-library-client";
import { PageHeader } from "@/components/page-header";
import { listAssetFolders, listAssets, type AssetSortOrder, type AssetTypeFilter } from "@/lib/assets";
import { DEMO_USER_ID, getOrCreateDemoUser } from "@/lib/credits";

type AssetsPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AssetsPage({ searchParams }: AssetsPageProps) {
  await getOrCreateDemoUser();

  const params = (await searchParams) || {};
  const type = (firstParam(params.type) || "ALL") as AssetTypeFilter;
  const folderId = firstParam(params.folderId);
  const order = (firstParam(params.order) === "asc" ? "asc" : "desc") as AssetSortOrder;

  const [assets, folders] = await Promise.all([
    listAssets(DEMO_USER_ID, {
      source: "UPLOADED",
      type,
      folderId,
      order,
    }),
    listAssetFolders(DEMO_USER_ID),
  ]);

  const assetItems = assets.map((asset) => ({
    id: asset.id,
    type: asset.type,
    source: asset.source,
    url: asset.url,
    name: asset.name || "",
    size: asset.size,
    mimeType: asset.mimeType,
    createdAt: asset.createdAt.toISOString(),
    folderName: asset.folder?.name || null,
    projectTitle: asset.project?.title || null,
    modelName: asset.task?.model.name || null,
    preview: asset.name || "",
  }));

  const folderItems = folders.map((folder) => ({
    id: folder.id,
    name: folder.name,
    assetCount: folder._count.assets,
  }));

  return (
    <>
      <PageHeader
        title="素材库"
        description="素材库只管理用户上传的创作原材料，重点服务图片和视频工作台。生成结果统一沉淀到我的项目。"
      />
      <AssetLibraryClient assets={assetItems} folders={folderItems} />
    </>
  );
}
