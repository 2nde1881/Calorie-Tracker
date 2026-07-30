import { groupByMeal } from "@/lib/meals";
import type { LogEntry, MealType } from "@/lib/types";
import MealSection from "./MealSection";

interface DailyLogProps {
  entries: LogEntry[];
  onRemove: (id: number) => void;
  onAddTo: (mealType: MealType) => void;
}

export default function DailyLog({
  entries,
  onRemove,
  onAddTo,
}: DailyLogProps) {
  const groups = groupByMeal(entries);
  const isDayEmpty = entries.length === 0;

  return (
    <section aria-label="Today's log" className="flex flex-col gap-5">
      {/* A real heading, not another eyebrow — stacking two tracked-out caps
          labels ("TODAY'S LOG" over "BREAKFAST") flattens the hierarchy and
          neither one wins. */}
      <h2 className="text-base font-semibold text-ink">Today&rsquo;s log</h2>

      {isDayEmpty ? (
        // Four empty meal slots on a fresh day is four times the noise and none
        // of the direction. One invitation, pointed at the first meal.
        <div className="rounded-card border border-dashed border-line-strong bg-card px-6 py-10 text-center">
          <p className="text-sm font-medium text-ink">Your day is empty</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-ink-soft">
            Add a food above, describe a meal in your own words, or take a photo
            of your plate.
          </p>
          <button
            type="button"
            onClick={() => onAddTo("breakfast")}
            className="mt-4 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-ink transition-colors hover:bg-brand-hover"
          >
            Log breakfast
          </button>
        </div>
      ) : (
        groups.map((group) => (
          <MealSection
            key={group.mealType}
            group={group}
            onRemove={onRemove}
            onAddTo={onAddTo}
          />
        ))
      )}
    </section>
  );
}
