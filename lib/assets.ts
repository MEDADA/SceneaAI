import { DEMO_USER_ID } from "@/lib/credits";
import { prisma } from "@/lib/prisma";

export type AssetSourceFilter = "ALL" | "GENERATED" | "UPLOADED";
export type AssetTypeFilter = "ALL" | "IMAGE" | "VIDEO" | "AUDIO" | "TEXT" | "OTHER";
export type AssetSortOrder = "asc" | "desc";

export type AssetListFilters = {
  source?: AssetSourceFilter;
  type?: AssetTypeFilter;
  folderId?: string;
  order?: AssetSortOrder;
};

export async function listAssets(userId = DEMO_USER_ID, filters: AssetListFilters = {}) {
  const source = filters.source || "ALL";
  const type = filters.type || "ALL";
  const order = filters.order === "asc" ? "asc" : "desc";
  const folderId = filters.folderId;

  return prisma.asset.findMany({
    where: {
      userId,
      ...(source === "ALL" ? {} : { source }),
      ...(type === "ALL" ? {} : { type }),
      ...(folderId ? { folderId } : {}),
    },
    orderBy: { createdAt: order },
    include: {
      folder: true,
      project: true,
      task: {
        include: {
          model: true,
        },
      },
    },
  });
}

export async function listAssetFolders(userId = DEMO_USER_ID) {
  return prisma.assetFolder.findMany({
    where: { userId },
    orderBy: [{ createdAt: "asc" }],
    include: {
      _count: {
        select: {
          assets: true,
        },
      },
    },
  });
}

export async function createAssetFolder({
  userId = DEMO_USER_ID,
  name,
  parentId,
}: {
  userId?: string;
  name: string;
  parentId?: string | null;
}) {
  const cleanName = name.trim();

  if (!cleanName) {
    throw new Error("FOLDER_NAME_REQUIRED");
  }

  if (cleanName.length > 40) {
    throw new Error("FOLDER_NAME_TOO_LONG");
  }

  return prisma.assetFolder.create({
    data: {
      userId,
      name: cleanName,
      parentId: parentId || null,
    },
  });
}
