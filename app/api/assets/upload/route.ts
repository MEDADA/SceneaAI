import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { DEMO_USER_ID, getOrCreateDemoUser } from "@/lib/credits";
import { prisma } from "@/lib/prisma";

const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp", "video/mp4", "video/quicktime", "video/webm"]);

function assetTypeFromMime(mimeType: string) {
  if (mimeType.startsWith("image/")) {
    return "IMAGE";
  }

  if (mimeType.startsWith("video/")) {
    return "VIDEO";
  }

  return "OTHER";
}

function safeFilename(filename: string) {
  const parsed = path.parse(filename || "upload");
  const base = parsed.name.replace(/[^a-zA-Z0-9-_]/g, "-").slice(0, 48) || "upload";
  const ext = parsed.ext.replace(/[^a-zA-Z0-9.]/g, "").slice(0, 12);

  return `${base}${ext}`;
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file");
  const userId = String(formData.get("userId") || DEMO_USER_ID);
  const folderId = String(formData.get("folderId") || "") || null;

  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "FILE_REQUIRED" }, { status: 400 });
  }

  if (!allowedMimeTypes.has(file.type)) {
    return NextResponse.json({ ok: false, error: "UNSUPPORTED_FILE_TYPE" }, { status: 400 });
  }

  const maxSize = file.type.startsWith("video/") ? 200 * 1024 * 1024 : 10 * 1024 * 1024;

  if (file.size > maxSize) {
    return NextResponse.json({ ok: false, error: "FILE_TOO_LARGE" }, { status: 400 });
  }

  if (userId === DEMO_USER_ID) {
    await getOrCreateDemoUser();
  }

  if (folderId) {
    const folder = await prisma.assetFolder.findFirst({
      where: {
        id: folderId,
        userId,
      },
      select: { id: true },
    });

    if (!folder) {
      return NextResponse.json({ ok: false, error: "FOLDER_NOT_FOUND" }, { status: 404 });
    }
  }

  const asset = await prisma.asset.create({
    data: {
      userId,
      folderId,
      type: assetTypeFromMime(file.type),
      source: "UPLOADED",
      url: "pending://upload",
      name: file.name,
      size: file.size,
      mimeType: file.type,
    },
  });

  const filename = `${asset.id}-${safeFilename(file.name)}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads", userId);
  const storageKey = `uploads/${userId}/${filename}`;
  const absolutePath = path.join(uploadDir, filename);

  await mkdir(uploadDir, { recursive: true });
  await writeFile(absolutePath, Buffer.from(await file.arrayBuffer()));

  const updatedAsset = await prisma.asset.update({
    where: { id: asset.id },
    data: {
      url: `/${storageKey}`,
      storageKey,
    },
  });

  return NextResponse.json({ ok: true, asset: updatedAsset });
}
