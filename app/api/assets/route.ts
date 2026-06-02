import { NextResponse } from "next/server";
import { listAssets, type AssetSortOrder, type AssetSourceFilter, type AssetTypeFilter } from "@/lib/assets";
import { DEMO_USER_ID, getOrCreateDemoUser } from "@/lib/credits";

function firstParam(value: string | null) {
  return value || undefined;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId") || DEMO_USER_ID;

  if (userId === DEMO_USER_ID) {
    await getOrCreateDemoUser();
  }

  const assets = await listAssets(userId, {
    source: (firstParam(searchParams.get("source")) || "UPLOADED") as AssetSourceFilter,
    type: (firstParam(searchParams.get("type")) || "ALL") as AssetTypeFilter,
    folderId: firstParam(searchParams.get("folderId")),
    order: (searchParams.get("order") === "asc" ? "asc" : "desc") as AssetSortOrder,
  });

  return NextResponse.json({
    assets: assets.map((asset) => ({
      id: asset.id,
      type: asset.type,
      source: asset.source,
      url: asset.url,
      name: asset.name || "",
      mimeType: asset.mimeType,
      createdAt: asset.createdAt.toISOString(),
      folderName: asset.folder?.name || null,
      projectTitle: asset.project?.title || null,
      modelName: asset.task?.model.name || null,
    })),
  });
}
