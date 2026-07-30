"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import {
  addLogEntries,
  addLogEntry,
  removeLogEntry,
  saveGoals,
} from "@/app/actions";
import { defaultMealForHour, MEAL_TYPES, sumEntries } from "@/lib/meals";
import type { Food, Goals, LogEntry, MealType } from "@/lib/types";
import AddFoodPanel from "./AddFoodPanel";
import AppHeader from "./AppHeader";
import DailyLog from "./DailyLog";
import DayGauge from "./DayGauge";
import ErrorNotice from "./ErrorNotice";
import GoalEditor from "./GoalEditor";
import MacroMeters from "./MacroMeters";

type OptimisticAction =
  | { type: "add"; entries: LogEntry[] }
  | { type: "remove"; id: number };

const SAVE_ERROR = "That didn't save. Check your connection and try again.";

interface CalorieTrackerAppProps {
  initialEntries: LogEntry[];
  initialGoals: Goals;
  today: string;
}

export default function CalorieTrackerApp({
  initialEntries,
  initialGoals,
  today,
}: CalorieTrackerAppProps) {
  const [entries, setEntries] = useState<LogEntry[]>(initialEntries);
  const [goals, setGoals] = useState<Goals>(initialGoals);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isGoalEditorOpen, setGoalEditorOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const addPanelRef = useRef<HTMLDivElement>(null);

  // Seeded from the clock so the common case needs no thought; it's plain
  // state, so choosing a different meal sticks for the rest of the session.
  const [mealType, setMealType] = useState<MealType>(() => defaultMealForHour());

  const [optimisticEntries, applyOptimistic] = useOptimistic<
    LogEntry[],
    OptimisticAction
  >(entries, (state, action) => {
    if (action.type === "add") return [...state, ...action.entries];
    return state.filter((e) => e.id !== action.id);
  });

  const totals = sumEntries(optimisticEntries);
  const perMeal = MEAL_TYPES.map((meal) => ({
    mealType: meal,
    calories: sumEntries(
      optimisticEntries.filter((e) => e.mealType === meal)
    ).calories,
  }));

  // Placeholder rows shown while the write is in flight. Ids are negative so
  // they never collide with real AUTOINCREMENT ids (and EntryCard reads that
  // sign to render them as pending), offset by index so a multi-item AI
  // estimate doesn't produce duplicate React keys.
  function toOptimisticEntry(food: Food, index: number): LogEntry {
    return {
      id: -(Date.now() + index),
      foodId: food.id,
      foodName: food.name,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      servingSize: food.servingSize,
      quantity: 1,
      mealType,
      loggedDate: today,
      createdAt: new Date().toISOString(),
    };
  }

  function handleAddFood(food: Food) {
    setSaveError(null);
    startTransition(async () => {
      applyOptimistic({ type: "add", entries: [toOptimisticEntry(food, 0)] });
      try {
        const savedEntry = await addLogEntry(food, mealType, 1);
        setEntries((prev) => [...prev, savedEntry]);
      } catch {
        setSaveError(SAVE_ERROR);
      }
    });
  }

  // Confirming an AI estimate can add several foods at once — one action, one
  // transaction, so the log never ends up half-written.
  function handleAddFoods(foods: Food[]) {
    if (foods.length === 0) return;
    setSaveError(null);
    startTransition(async () => {
      applyOptimistic({ type: "add", entries: foods.map(toOptimisticEntry) });
      try {
        const savedEntries = await addLogEntries(foods, mealType, 1);
        setEntries((prev) => [...prev, ...savedEntries]);
      } catch {
        setSaveError(SAVE_ERROR);
      }
    });
  }

  function handleRemoveEntry(id: number) {
    setSaveError(null);
    startTransition(async () => {
      applyOptimistic({ type: "remove", id });
      try {
        await removeLogEntry(id);
        setEntries((prev) => prev.filter((e) => e.id !== id));
      } catch {
        setSaveError("That didn't remove. Try again.");
      }
    });
  }

  function handleSaveGoals(next: Goals) {
    const previous = goals;
    setGoalEditorOpen(false);
    setGoals(next);
    startTransition(async () => {
      try {
        setGoals(await saveGoals(next));
      } catch {
        setGoals(previous);
        setSaveError("Your goals didn't save. Try again.");
      }
    });
  }

  /** Empty-meal prompts jump to the add panel with that meal already selected. */
  function handleAddTo(meal: MealType) {
    setMealType(meal);
    addPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <>
      <AppHeader
        today={today}
        isSaving={isPending}
        onEditGoal={() => setGoalEditorOpen(true)}
      />

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-5 sm:px-6 sm:pt-6">
        <div className="flex flex-col gap-5 sm:gap-6">
          <DayGauge
            totals={totals}
            goal={goals.calories}
            perMeal={perMeal}
            onEditGoal={() => setGoalEditorOpen(true)}
          />

          <MacroMeters totals={totals} goals={goals} />

          {saveError && (
            <ErrorNotice
              message={saveError}
              onDismiss={() => setSaveError(null)}
            />
          )}

          <div ref={addPanelRef} className="scroll-mt-20">
            <AddFoodPanel
              mealType={mealType}
              onMealTypeChange={setMealType}
              onAddFood={handleAddFood}
              onAddFoods={handleAddFoods}
            />
          </div>

          <DailyLog
            entries={optimisticEntries}
            onRemove={handleRemoveEntry}
            onAddTo={handleAddTo}
          />
        </div>
      </main>

      <GoalEditor
        goals={goals}
        open={isGoalEditorOpen}
        onClose={() => setGoalEditorOpen(false)}
        onSave={handleSaveGoals}
      />
    </>
  );
}
