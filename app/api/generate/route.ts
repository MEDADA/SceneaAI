import { NextResponse } from "next/server";
import { createGenerationTask, DEMO_USER_ID, getOrCreateDemoUser } from "@/lib/credits";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));

  if (!body.modelId) {
    return NextResponse.json({ error: "MODEL_ID_REQUIRED" }, { status: 400 });
  }

  if ((body.userId || DEMO_USER_ID) === DEMO_USER_ID) {
    await getOrCreateDemoUser();
  }

  try {
    const result = await createGenerationTask({
      userId: body.userId || DEMO_USER_ID,
      modelId: body.modelId,
      templateId: body.templateId,
      prompt: body.prompt,
      templateInput: body.templateInput,
      systemPrompt: body.systemPrompt,
      negativePrompt: body.negativePrompt,
      outputSchema: body.outputSchema,
      defaultParams: body.defaultParams,
      assetIds: Array.isArray(body.assetIds) ? body.assetIds : [],
      quantity: body.quantity,
      simulateFailure: body.simulateFailure,
      async: Boolean(body.async),
    });

    if (!result.ok && result.reason === "INSUFFICIENT_CREDITS") {
      return NextResponse.json(result, { status: 402 });
    }

    if (!result.ok && result.reason === "GENERATION_FAILED") {
      return NextResponse.json(result, { status: 500 });
    }

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
