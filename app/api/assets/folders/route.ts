import { NextResponse } from "next/server";
import { createAssetFolder, listAssetFolders } from "@/lib/assets";
import { DEMO_USER_ID, getOrCreateDemoUser } from "@/lib/credits";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId") || DEMO_USER_ID;

  if (userId === DEMO_USER_ID) {
    await getOrCreateDemoUser();
  }

  const folders = await listAssetFolders(userId);

  return NextResponse.json({ folders });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const userId = body.userId || DEMO_USER_ID;

  if (userId === DEMO_USER_ID) {
    await getOrCreateDemoUser();
  }

  try {
    const folder = await createAssetFolder({
      userId,
      name: String(body.name || ""),
      parentId: body.parentId || null,
    });

    return NextResponse.json({ ok: true, folder });
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
