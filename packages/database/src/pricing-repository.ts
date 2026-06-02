import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { defaultPricingPackages } from "./pricing";

function toPrismaJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
}
function defaultPackage(id: string) {
  const pricingPackage = defaultPricingPackages.find((item) => item.id === id);
  if (!pricingPackage) throw new Error(`DEFAULT_PRICING_PACKAGE_NOT_FOUND:${id}`);
  return pricingPackage;
}

export async function ensureDefaultPricingPackagesSeeded() {
  await Promise.all(
    defaultPricingPackages.map((item) =>
      prisma.pricingPackage.upsert({
        where: { id: item.id },
        update: {},
        create: {
          ...item,
          features: toPrismaJson(item.features),
        },
      }),
    ),
  );

  const creator = defaultPackage("creator-pack");
  const pro = defaultPackage("pro-pack");

  // Migrate only untouched legacy defaults. Explicit operator changes must win.
  await prisma.pricingPackage.updateMany({
    where: {
      id: "creator-pack",
      priceCents: 9900,
      credits: 1800,
      bonusCredits: 200,
      sortOrder: 20,
    },
    data: {
      credits: creator.credits,
      bonusCredits: creator.bonusCredits,
      sortOrder: creator.sortOrder,
      features: toPrismaJson(creator.features),
    },
  });

  await prisma.pricingPackage.updateMany({
    where: {
      id: "pro-pack",
      priceCents: 29900,
      credits: 6800,
      bonusCredits: 1200,
      sortOrder: 30,
    },
    data: {
      credits: pro.credits,
      bonusCredits: pro.bonusCredits,
      sortOrder: pro.sortOrder,
      features: toPrismaJson(pro.features),
    },
  });
}
