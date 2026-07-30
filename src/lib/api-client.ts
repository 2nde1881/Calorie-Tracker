import { MAX_IMAGE_BYTES, resolveImageMediaType } from "./image";
import type { NutritionEstimate } from "./nutrition";

export { MAX_IMAGE_BYTES };

const NETWORK_ERROR =
  "Couldn't reach the server — check your connection and try again.";
const UNEXPECTED_ERROR = "Something went wrong. Please try again.";

/**
 * Both nutrition routes answer with the estimate on 200 and `{ error }`
 * otherwise, so branch on `res.ok` and surface the server's own wording — it
 * already explains the common failures (bad image, model couldn't answer) in
 * friendly language.
 */
async function readEstimate(response: Response): Promise<NutritionEstimate> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error(UNEXPECTED_ERROR);
  }

  if (!response.ok) {
    const message =
      typeof body === "object" && body !== null && "error" in body
        ? (body as { error: unknown }).error
        : undefined;
    throw new Error(typeof message === "string" ? message : UNEXPECTED_ERROR);
  }

  return body as NutritionEstimate;
}

export async function lookupNutritionByText(
  description: string
): Promise<NutritionEstimate> {
  const trimmed = description.trim();
  if (!trimmed) {
    throw new Error("Describe what you ate first.");
  }

  let response: Response;
  try {
    response = await fetch("/api/nutrition/text", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description: trimmed }),
    });
  } catch {
    throw new Error(NETWORK_ERROR);
  }

  return readEstimate(response);
}

export async function lookupNutritionByImage(
  file: File
): Promise<NutritionEstimate> {
  // Mirror the route's own limits so obvious mistakes never reach Gemini.
  // Note this must not lean on `file.type` alone — see resolveImageMediaType.
  if (!resolveImageMediaType(file.name, file.type)) {
    throw new Error("That file isn't an image — pick a photo instead.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("That photo is over 10MB. Try a smaller one.");
  }

  const formData = new FormData();
  formData.append("image", file);

  let response: Response;
  try {
    response = await fetch("/api/nutrition/image", {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new Error(NETWORK_ERROR);
  }

  return readEstimate(response);
}
