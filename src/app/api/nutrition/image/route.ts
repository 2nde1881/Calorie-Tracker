import { NextResponse } from "next/server";
import { generateText, NoObjectGeneratedError, Output } from "ai";
import {
  NUTRITION_SYSTEM_PROMPT,
  nutritionEstimateSchema,
  nutritionModel,
} from "@/lib/gemini";

import { MAX_IMAGE_BYTES, resolveImageMediaType } from "@/lib/image";

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Request must be multipart/form-data." },
      { status: 400 }
    );
  }

  const image = formData.get("image");

  if (!(image instanceof File)) {
    return NextResponse.json(
      { error: "An 'image' file field is required." },
      { status: 400 }
    );
  }

  // Browsers report an empty type for .heic on Windows, so fall back to the
  // extension rather than rejecting a real photo.
  const mediaType = resolveImageMediaType(image.name, image.type);

  if (!mediaType) {
    return NextResponse.json(
      { error: "Uploaded file must be an image." },
      { status: 400 }
    );
  }

  if (image.size > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { error: "Image must be 10MB or smaller." },
      { status: 400 }
    );
  }

  try {
    const imageBytes = new Uint8Array(await image.arrayBuffer());

    const { output } = await generateText({
      model: nutritionModel,
      system: NUTRITION_SYSTEM_PROMPT,
      output: Output.object({ schema: nutritionEstimateSchema }),
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Identify the foods in this meal photo and estimate their nutrition.",
            },
            {
              type: "file",
              data: imageBytes,
              mediaType,
            },
          ],
        },
      ],
    });

    return NextResponse.json(output);
  } catch (error) {
    if (NoObjectGeneratedError.isInstance(error)) {
      return NextResponse.json(
        { error: "Gemini could not produce a valid nutrition estimate for that image." },
        { status: 502 }
      );
    }
    console.error("Nutrition image lookup failed:", error);
    return NextResponse.json(
      { error: "Failed to estimate nutrition. Please try again." },
      { status: 500 }
    );
  }
}
