import { prisma } from "@/lib/prisma";
import { ensureDefaultPricingPackagesSeeded } from "@ai-generation-hub/database/pricing-repository";

function jsonArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

async function ensureAdminPricingPackagesSeeded() {
  await ensureDefaultPricingPackagesSeeded();
}

export async function listAdminPricingPackages() {
  await ensureAdminPricingPackagesSeeded();

  const packages = await prisma.pricingPackage.findMany({
    orderBy: [{ sortOrder: "asc" }, { priceCents: "asc" }],
  });

  return packages.map((item) => ({
    ...item,
    features: jsonArray(item.features),
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  }));
}
