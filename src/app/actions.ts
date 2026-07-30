"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { deleteLogEntry, insertLogEntries, insertLogEntry } from "@/lib/db";
import { getLocalDateString } from "@/lib/date";
import { GOALS_COOKIE, normalizeGoals } from "@/lib/goals";
import { isMealType } from "@/lib/meals";
import type { Food, Goals, LogEntry, MealType } from "@/lib/types";

function safeMeal(mealType: unknown): MealType {
  return isMealType(mealType) ? mealType : "snack";
}

export async function addLogEntry(
  food: Food,
  mealType: MealType,
  quantity: number = 1
): Promise<LogEntry> {
  const entry = insertLogEntry({
    foodId: food.id,
    foodName: food.name,
    calories: food.calories,
    protein: food.protein,
    carbs: food.carbs,
    fat: food.fat,
    servingSize: food.servingSize,
    quantity,
    mealType: safeMeal(mealType),
    loggedDate: getLocalDateString(),
  });
  revalidatePath("/");
  return entry;
}

const MAX_BATCH_SIZE = 20;

function sanitizeNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : 0;
}

function sanitizeText(value: unknown, fallback: string): string {
  const text = typeof value === "string" ? value.trim().slice(0, 120) : "";
  return text.length > 0 ? text : fallback;
}

/**
 * Log several foods at once — used when confirming an AI nutrition estimate,
 * which can identify multiple foods in one meal. Unlike quick-add, these values
 * originate from a model response that round-tripped through the client, so
 * every field is coerced to something the schema (and the totals bar) can trust.
 */
export async function addLogEntries(
  foods: Food[],
  mealType: MealType,
  quantity: number = 1
): Promise<LogEntry[]> {
  if (!Array.isArray(foods) || foods.length === 0) {
    throw new Error("No foods to log.");
  }
  if (foods.length > MAX_BATCH_SIZE) {
    throw new Error(`Cannot log more than ${MAX_BATCH_SIZE} foods at once.`);
  }

  const loggedDate = getLocalDateString();
  const meal = safeMeal(mealType);
  const entries = insertLogEntries(
    foods.map((food) => ({
      foodId: sanitizeText(food?.id, "ai-item"),
      foodName: sanitizeText(food?.name, "Unknown food"),
      calories: sanitizeNumber(food?.calories),
      protein: sanitizeNumber(food?.protein),
      carbs: sanitizeNumber(food?.carbs),
      fat: sanitizeNumber(food?.fat),
      servingSize: sanitizeText(food?.servingSize, "1 serving"),
      quantity: sanitizeNumber(quantity) || 1,
      mealType: meal,
      loggedDate,
    }))
  );

  revalidatePath("/");
  return entries;
}

export async function removeLogEntry(id: number): Promise<void> {
  deleteLogEntry(id);
  revalidatePath("/");
}

/**
 * Goals are a personal setting, not shared data, so they live in a cookie
 * rather than the log database — the server can read them while rendering,
 * which keeps the gauge from flashing a wrong target on first paint.
 */
export async function saveGoals(goals: Goals): Promise<Goals> {
  const normalized = normalizeGoals(goals);
  const store = await cookies();
  store.set(GOALS_COOKIE, JSON.stringify(normalized), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  revalidatePath("/");
  return normalized;
}
