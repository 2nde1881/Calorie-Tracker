"use client";

import { MEAL_LABELS, MEAL_TYPES } from "@/lib/meals";
import type { MealType } from "@/lib/types";

interface MealPickerProps {
  value: MealType;
  onChange: (mealType: MealType) => void;
}

/**
 * Which meal the next add lands in. It sits above the input tabs rather than
 * inside each one, because the answer is the same whether you quick-add, type,
 * or photograph — asking three times would be three chances to get it wrong.
 */
export default function MealPicker({ value, onChange }: MealPickerProps) {
  return (
    <fieldset>
      <legend className="eyebrow mb-2">Add to</legend>
      {/* A four-up grid rather than a wrapping row: four equal pills stay one
          tidy line at every width, instead of orphaning "Snacks" onto its own
          row on a phone. */}
      <div className="grid grid-cols-4 gap-1.5">
        {MEAL_TYPES.map((mealType) => {
          const isActive = mealType === value;
          return (
            <button
              key={mealType}
              type="button"
              aria-pressed={isActive}
              onClick={() => onChange(mealType)}
              className={
                isActive
                  ? "rounded-full border border-brand bg-brand px-2 py-1.5 text-xs font-medium text-brand-ink transition-colors"
                  : "rounded-full border border-line bg-card px-2 py-1.5 text-xs font-medium text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
              }
            >
              {MEAL_LABELS[mealType]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
