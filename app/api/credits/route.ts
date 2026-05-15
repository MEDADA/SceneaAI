import { NextResponse } from "next/server";
import { DEMO_USER_ID, getOrCreateDemoUser } from "@/lib/credits";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId") || DEMO_USER_ID;

  if (userId === DEMO_USER_ID) {
    await getOrCreateDemoUser();
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      credits: true,
      role: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: "USER_NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({ user });
}
