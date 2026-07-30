import type { Goals } from "./types";

export const GOALS_COOKIE = "ct_goals";

/**
 * A middle-of-the-road 2,000 kcal day split 30/40/30 by calories
 * (protein and carbs at 4 kcal/g, fat at 9). Only a starting point — the
 * point of the goal editor is that these are the first thing a user changes.
 */
export const DEFAULT_GOALS: Goals = {
  calories: 2000,
  protein: 150,
  carbs: 200,
  fat: 67,
};

export const GOAL_LIMITS = {
  calories: { min: 800, max: 8000 },
  protein: { min: 0, max: 500 },
  carbs: { min: 0, max: 800 },
  fat: { min: 0, max: 400 },
} as const;

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

/** Coerce anything into a usable Goals — the cookie is user-editable input. */
export function normalizeGoals(raw: unknown): Goals {
  const g = (raw ?? {}) as Partial<Record<keyof Goals, unknown>>;
  return {
    calories: clamp(g.calories, GOAL_LIMITS.calories.min, GOAL_LIMITS.calories.max, DEFAULT_GOALS.calories),
    protein: clamp(g.protein, GOAL_LIMITS.protein.min, GOAL_LIMITS.protein.max, DEFAULT_GOALS.protein),
    carbs: clamp(g.carbs, GOAL_LIMITS.carbs.min, GOAL_LIMITS.carbs.max, DEFAULT_GOALS.carbs),
    fat: clamp(g.fat, GOAL_LIMITS.fat.min, GOAL_LIMITS.fat.max, DEFAULT_GOALS.fat),
  };
}

export function parseGoalsCookie(value: string | undefined): Goals {
  if (!value) return DEFAULT_GOALS;
  try {
    return normalizeGoals(JSON.parse(value));
  } catch {
    return DEFAULT_GOALS;
  }
}

export type GoalStatus = "good" | "warn" | "over";

/**
 * Where the day sits against the calorie goal. Amber starts at 85% rather than
 * at the goal itself: the useful warning is "you have one small meal left",
 * not "you already went over".
 */
export function goalStatus(consumed: number, goal: number): GoalStatus {
  if (goal <= 0) return "good";
  const ratio = consumed / goal;
  if (ratio > 1) return "over";
  if (ratio >= 0.85) return "warn";
  return "good";
}

export const STATUS_TEXT: Record<GoalStatus, string> = {
  good: "On track",
  warn: "Nearly there",
  over: "Over goal",
};
