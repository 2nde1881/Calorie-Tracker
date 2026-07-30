import { MEAL_EMPTY_COPY, type MealGroup } from "@/lib/meals";
import type { MealType } from "@/lib/types";
import EntryCard from "./EntryCard";

interface MealSectionProps {
  group: MealGroup;
  onRemove: (id: number) => void;
  onAddTo: (mealType: MealType) => void;
}

export default function MealSection({
  group,
  onRemove,
  onAddTo,
}: MealSectionProps) {
  const { mealType, label, entries, totals } = group;
  const isEmpty = entries.length === 0;

  return (
    <section aria-labelledby={`meal-${mealType}`} className="flex flex-col gap-2">
      {/* The leader rule between name and total is the nutrition panel's device
          for tying a label to its figure across a gap. */}
      <div className="flex items-baseline gap-3">
        <h3 id={`meal-${mealType}`} className="eyebrow shrink-0 text-ink">
          {label}
        </h3>
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
        <span className="num shrink-0 text-xs font-semibold text-ink-soft">
          {isEmpty ? "—" : `${Math.round(totals.calories).toLocaleString()} cal`}
        </span>
      </div>

      {isEmpty ? (
        // Deliberately not a dashed card: with four meals on screen, four
        // dashed boxes read as four holes in the page. A quiet line with a plus
        // says "nothing here yet, and here's the way to fix it" at a fraction
        // of the visual weight.
        <button
          type="button"
          onClick={() => onAddTo(mealType)}
          className="group flex items-center gap-2 rounded-lg px-1 py-1.5 text-left text-sm text-ink-faint transition-colors hover:text-brand"
        >
          <span
            aria-hidden="true"
            className="flex h-5 w-5 items-center justify-center rounded-full border border-line-strong text-ink-faint transition-colors group-hover:border-brand group-hover:text-brand"
          >
            <svg
              viewBox="0 0 12 12"
              className="h-2.5 w-2.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M6 2v8M2 6h8" />
            </svg>
          </span>
          {MEAL_EMPTY_COPY[mealType]}
        </button>
      ) : (
        <ul className="flex flex-col gap-2">
          {entries.map((entry) => (
            <EntryCard key={entry.id} entry={entry} onRemove={onRemove} />
          ))}
        </ul>
      )}
    </section>
  );
}
