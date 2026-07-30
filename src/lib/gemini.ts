import { createGoogleGenerativeAI } from "@ai-sdk/google";

// The estimate schema and its types live in ./nutrition so client components
// can share them without pulling this module's Google provider (and its
// GEMINI_API_KEY read) into the browser bundle. Re-exported here so the route
// handlers keep importing everything they need from one place.
export {
  nutritionEstimateSchema,
  type NutritionEstimate,
  type NutritionItem,
} from "./nutrition";

const google = createGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Lite tier: nutrition estimation is a short, well-bounded task, so the
// cheapest fast multimodal model is enough for both the text and photo routes.
// Pinned rather than using the `gemini-flash-lite-latest` alias so the model
// can't change under us silently — but note that pins do get retired
// (`gemini-2.5-flash-lite` was closed to new API keys), so if a request starts
// failing with "no longer available", check the current list with:
//   curl "https://generativelanguage.googleapis.com/v1beta/models?key=$GEMINI_API_KEY"
export const nutritionModel = google("gemini-3.5-flash-lite");

export const NUTRITION_SYSTEM_PROMPT = `You are a nutrition estimation assistant for a personal calorie tracker.
Identify each distinct food, estimate a realistic serving size for it, and estimate its calories, protein, carbs, and fat using typical preparation methods and standard nutrition data.
Break combined meals into their separate food items rather than one combined entry.
Use your best estimate even if exact details are unclear — always return a complete, plausible answer.
The totalCalories/totalProtein/totalCarbs/totalFat fields must equal the sum of the individual items.`;
