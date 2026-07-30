import { z } from "zod";
import type { Food } from "./types";

// Lives here rather than in gemini.ts so client components can import the
// estimate types and helpers without pulling the Google provider (and the
// GEMINI_API_KEY read) into the browser bundle.

export const nutritionEstimateSchema = z.object({
  items: z
    .array(
      z.object({
        name: z.string().describe("Name of the identified food item"),
        servingSize: z
          .string()
          .describe('Estimated serving size, e.g. "1 cup", "150g", "1 medium"'),
        calories: z.number().describe("Estimated calories for this item at this serving size"),
        protein: z.number().describe("Estimated protein in grams"),
        carbs: z.number().describe("Estimated carbohydrates in grams"),
        fat: z.number().describe("Estimated fat in grams"),
      })
    )
    .describe("Each distinct food identified, one entry per food"),
  totalCalories: z.number().describe("Sum of calories across all items"),
  totalProtein: z.number().describe("Sum of protein (grams) across all items"),
  totalCarbs: z.number().describe("Sum of carbohydrates (grams) across all items"),
  totalFat: z.number().describe("Sum of fat (grams) across all items"),
});

export type NutritionEstimate = z.infer<typeof nutritionEstimateSchema>;

/** One identified food from an estimate — a `Food` without an id. */
export type NutritionItem = NutritionEstimate["items"][number];

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "item"
  );
}

/**
 * Turn an AI-identified item into a `Food` the log can store. AI results have
 * no catalog id, so we synthesize one prefixed with `ai-` — logged rows stay
 * traceable to an AI lookup, and `seed` (the item's index) keeps ids unique
 * when one estimate identifies the same food twice.
 */
export function nutritionItemToFood(
  item: NutritionItem,
  seed: string | number
): Food {
  return {
    id: `ai-${slugify(item.name)}-${seed}`,
    name: item.name,
    calories: item.calories,
    protein: item.protein,
    carbs: item.carbs,
    fat: item.fat,
    servingSize: item.servingSize,
  };
}
