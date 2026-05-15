import { NextResponse } from "next/server";
import { calculateCreditCost } from "@/lib/credits";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));

  try {
    const result = await calculateCreditCost(body.modelId, body.quantity, body.quality);

    return NextResponse.json({
      model: {
        id: result.model.id,
        name: result.model.name,
        pricePerUse: result.model.pricePerUse,
      },
      quantity: result.quantity,
      cost: result.cost,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
