import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const transactions = await prisma.creditTransaction.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          credits: true,
        },
      },
      task: {
        select: {
          id: true,
          status: true,
          modelId: true,
          creditsCost: true,
          createdAt: true,
        },
      },
    },
  });

  return NextResponse.json({ transactions });
}
