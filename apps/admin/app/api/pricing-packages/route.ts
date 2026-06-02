import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type PricingPayload = {
  id?: string;
  name?: string;
  description?: string;
  priceCents?: number;
  currency?: string;
  credits?: number;
  bonusCredits?: number;
  billingPeriod?: string;
  features?: string[];
  status?: string;
  isRecommended?: boolean;
  sortOrder?: number;
};

const allowedStatuses = new Set(["ACTIVE", "DRAFT", "DISABLED"]);
const allowedBillingPeriods = new Set(["ONE_TIME", "MONTHLY", "YEARLY"]);
const allowedCurrencies = new Set(["CNY", "USD"]);

function cleanList(value: unknown) {
  return Array.isArray(value)
    ? value.map((item) => String(item).trim()).filter(Boolean)
    : [];
}

function toInt(value: unknown, fallback = 0) {
  const parsed = Number(value ?? fallback);
  return Number.isFinite(parsed) ? Math.round(parsed) : Number.NaN;
}

function validatePayload(body: PricingPayload, isCreate: boolean) {
  const id = body.id?.trim();
  const name = body.name?.trim();
  const description = body.description?.trim();
  const currency = body.currency?.trim() || "CNY";
  const billingPeriod = body.billingPeriod?.trim() || "ONE_TIME";
  const status = body.status?.trim() || "DRAFT";
  const priceCents = toInt(body.priceCents);
  const credits = toInt(body.credits);
  const bonusCredits = toInt(body.bonusCredits);
  const sortOrder = toInt(body.sortOrder);

  if (isCreate && !id) return { error: "PRICING_PACKAGE_ID_REQUIRED" };
  if (!name) return { error: "PRICING_PACKAGE_NAME_REQUIRED" };
  if (!description) return { error: "PRICING_PACKAGE_DESCRIPTION_REQUIRED" };
  if (!allowedCurrencies.has(currency)) return { error: "PRICING_PACKAGE_CURRENCY_INVALID" };
  if (!allowedBillingPeriods.has(billingPeriod)) return { error: "PRICING_PACKAGE_PERIOD_INVALID" };
  if (!allowedStatuses.has(status)) return { error: "PRICING_PACKAGE_STATUS_INVALID" };
  if (!Number.isFinite(priceCents) || priceCents < 0) return { error: "PRICING_PACKAGE_PRICE_INVALID" };
  if (!Number.isFinite(credits) || credits < 0) return { error: "PRICING_PACKAGE_CREDITS_INVALID" };
  if (!Number.isFinite(bonusCredits) || bonusCredits < 0) return { error: "PRICING_PACKAGE_BONUS_INVALID" };
  if (!Number.isFinite(sortOrder) || sortOrder < 0) return { error: "PRICING_PACKAGE_SORT_INVALID" };

  return {
    data: {
      id,
      name,
      description,
      priceCents,
      currency,
      credits,
      bonusCredits,
      billingPeriod,
      features: cleanList(body.features),
      status,
      isRecommended: Boolean(body.isRecommended),
      sortOrder,
    },
  };
}

function serializePricingPackage(item: {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  currency: string;
  credits: number;
  bonusCredits: number;
  billingPeriod: string;
  features: unknown;
  status: string;
  isRecommended: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    ...item,
    features: cleanList(item.features),
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as PricingPayload;
  const parsed = validatePayload(body, true);

  if ("error" in parsed) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
  }

  try {
    const pricingPackage = await prisma.pricingPackage.create({
      data: {
        ...parsed.data,
        id: parsed.data.id!,
      },
    });

    return NextResponse.json({ ok: true, package: serializePricingPackage(pricingPackage) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "PRICING_PACKAGE_CREATE_FAILED";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
