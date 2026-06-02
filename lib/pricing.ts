import { prisma } from "@/lib/prisma";
import { ensureDefaultPricingPackagesSeeded } from "@ai-generation-hub/database/pricing-repository";

function jsonArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export async function ensurePricingPackagesSeeded() {
  await ensureDefaultPricingPackagesSeeded();
}

export async function listPricingPackages(includeHidden = false) {
  await ensurePricingPackagesSeeded();

  const packages = await prisma.pricingPackage.findMany({
    where: includeHidden ? undefined : { status: "ACTIVE" },
    orderBy: [{ sortOrder: "asc" }, { priceCents: "asc" }],
  });

  return packages.map((item) => ({
    ...item,
    features: jsonArray(item.features),
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  }));
}
