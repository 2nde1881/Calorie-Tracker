import { NextResponse } from "next/server";
import { generateText, NoObjectGeneratedError, Output } from "ai";
import {
  NUTRITION_SYSTEM_PROMPT,
  nutritionEstimateSchema,
  nutritionModel,
} from "@/lib/gemini";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const description =
    typeof body === "object" && body !== null && "description" in body
      ? (body as { description: unknown }).description
      : undefined;

  if (typeof description !== "string" || description.trim().length === 0) {
    return NextResponse.json(
      { error: "A non-empty 'description' string is required." },
      { status: 400 }
    );
  }

  try {
    const { output } = await generateText({
      model: nutritionModel,
      system: NUTRITION_SYSTEM_PROMPT,
      output: Output.object({ schema: nutritionEstimateSchema }),
      prompt: `Estimate the nutrition for this meal description: "${description.trim()}"`,
    });

    return NextResponse.json(output);
  } catch (error) {
    if (NoObjectGeneratedError.isInstance(error)) {
      return NextResponse.json(
        { error: "Gemini could not produce a valid nutrition estimate for that description." },
        { status: 502 }
      );
    }
    console.error("Nutrition text lookup failed:", error);
    return NextResponse.json(
      { error: "Failed to estimate nutrition. Please try again." },
      { status: 500 }
    );
  }
}
