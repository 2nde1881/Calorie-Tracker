import type { LogEntry, MealType, Totals } from "./types";

export const MEAL_TYPES: MealType[] = ["breakfast", "lunch", "dinner", "snack"];

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snacks",
};

/** Shown in a meal group that has nothing in it yet — an invitation, not a shrug. */
export const MEAL_EMPTY_COPY: Record<MealType, string> = {
  breakfast: "Add your first meal of the day",
  lunch: "Add what you had for lunch",
  dinner: "Add what you had for dinner",
  snack: "Add anything you ate between meals",
};

export function isMealType(value: unknown): value is MealType {
  return (
    typeof value === "string" && (MEAL_TYPES as string[]).includes(value)
  );
}

/**
 * Which meal to preselect when the add panel opens. Guessing from the clock is
 * right often enough to save a tap, and the user can always change it — so the
 * boundaries are picked to fail toward "snack" rather than toward a wrong meal.
 */
export function defaultMealForHour(hour: number = new Date().getHours()): MealType {
  if (hour >= 4 && hour < 11) return "breakfast";
  if (hour >= 11 && hour < 16) return "lunch";
  if (hour >= 16 && hour < 22) return "dinner";
  return "snack";
}

export const EMPTY_TOTALS: Totals = { calories: 0, protein: 0, carbs: 0, fat: 0 };

export function sumEntries(entries: LogEntry[]): Totals {
  return entries.reduce<Totals>(
    (acc, e) => ({
      calories: acc.calories + e.calories * e.quantity,
      protein: acc.protein + e.protein * e.quantity,
      carbs: acc.carbs + e.carbs * e.quantity,
      fat: acc.fat + e.fat * e.quantity,
    }),
    EMPTY_TOTALS
  );
}

export interface MealGroup {
  mealType: MealType;
  label: string;
  entries: LogEntry[];
  totals: Totals;
}

/**
 * Always returns all four meals in day order, including empty ones. A fixed
 * skeleton means the log doesn't reshuffle as foods are added, and each empty
 * meal doubles as a prompt for what to log next.
 */
export function groupByMeal(entries: LogEntry[]): MealGroup[] {
  return MEAL_TYPES.map((mealType) => {
    const mealEntries = entries.filter((e) => e.mealType === mealType);
    return {
      mealType,
      label: MEAL_LABELS[mealType],
      entries: mealEntries,
      totals: sumEntries(mealEntries),
    };
  });
}
