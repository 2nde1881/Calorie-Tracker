import { goalStatus, STATUS_TEXT, type GoalStatus } from "@/lib/goals";
import { MEAL_LABELS } from "@/lib/meals";
import type { MealType, Totals } from "@/lib/types";


interface DayGaugeProps {
  totals: Totals;
  goal: number;
  perMeal: { mealType: MealType; calories: number }[];
  onEditGoal: () => void;
}

const STATUS_FILL: Record<GoalStatus, string> = {
  good: "var(--good)",
  warn: "var(--warn)",
  over: "var(--over)",
};

const STATUS_CHIP: Record<GoalStatus, string> = {
  good: "bg-good-tint text-good",
  warn: "bg-warn-tint text-warn",
  over: "bg-over-tint text-over",
};

/**
 * Segments step down in weight along the strip so adjacent meals separate
 * without a legend. The step is applied by *position among the meals actually
 * present*, not by which meal it is — a day of nothing but snacks should be one
 * solid bar, not one ghost at 44%. The range stops at 0.72 for the same
 * reason: past that the fill stops reading as filled.
 */
const SHADE_STEPS = [1, 0.9, 0.81, 0.72];

/**
 * The signature element: the day's calorie budget drawn as one measured strip.
 *
 * It is a single bar, coloured green / amber / red by how the day is going, but
 * divided into segments by meal — so it answers "how much is left?" and "what
 * used it up?" in the same glance. The strip is scaled to whichever is larger,
 * the goal or what's been eaten, which means going over doesn't break the
 * drawing: the goal marker simply slides in from the right edge.
 */
export default function DayGauge({
  totals,
  goal,
  perMeal,
  onEditGoal,
}: DayGaugeProps) {
  const consumed = Math.round(totals.calories);
  const status = goalStatus(consumed, goal);
  const remaining = goal - consumed;
  const scale = Math.max(goal, consumed, 1);
  const isEmpty = consumed === 0;

  const segments = perMeal.filter((m) => m.calories > 0);
  const goalMarkerPercent = (goal / scale) * 100;

  return (
    <section
      aria-label="Calories against your daily goal"
      className="rounded-card border border-line bg-card p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="eyebrow">{remaining >= 0 ? "Remaining" : "Over by"}</h2>
          <p className="mt-1 flex items-baseline gap-2">
            <span className="num text-5xl font-bold leading-none sm:text-6xl">
              {Math.abs(remaining).toLocaleString()}
            </span>
            <span className="text-sm text-ink-soft">cal</span>
          </p>
          <p className="mt-2 text-sm text-ink-soft">
            <span className="num font-medium text-ink">
              {consumed.toLocaleString()}
            </span>{" "}
            eaten of{" "}
            <button
              type="button"
              onClick={onEditGoal}
              className="num font-medium text-ink underline decoration-line-strong decoration-2 underline-offset-4 transition-colors hover:decoration-brand"
            >
              {goal.toLocaleString()}
            </button>{" "}
            goal
          </p>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_CHIP[status]}`}
        >
          {STATUS_TEXT[status]}
        </span>
      </div>

      {/* The measured strip. */}
      <div className="mt-5">
        <div
          role="meter"
          aria-valuemin={0}
          aria-valuemax={goal}
          aria-valuenow={consumed}
          aria-valuetext={`${consumed} of ${goal} calories`}
          className="relative h-5 w-full overflow-hidden rounded-full bg-sunken ring-1 ring-inset ring-line"
        >
          {/* Quarter ticks, printed on the empty part of the track the way a
              measuring jug is marked — they give the fill something to be read
              against instead of floating. */}
          {[25, 50, 75].map((pct) => (
            <span
              key={pct}
              aria-hidden="true"
              className="absolute top-0 h-full w-px bg-line"
              style={{ left: `${(pct / 100) * goalMarkerPercent}%` }}
            />
          ))}

          {/* inset-0, not inset-y-0: an absolutely positioned box with no
              width shrinks to fit, and the segments' percentage widths would
              then resolve against zero — an empty bar. */}
          <div className="absolute inset-0 flex">
            {segments.map((segment, index) => (
              <span
                key={segment.mealType}
                className="h-full shrink-0 border-r border-card/60 transition-[width] duration-500 ease-out last:border-r-0"
                style={{
                  width: `${(segment.calories / scale) * 100}%`,
                  background: STATUS_FILL[status],
                  opacity: SHADE_STEPS[index] ?? 0.72,
                }}
                title={`${MEAL_LABELS[segment.mealType]}: ${Math.round(
                  segment.calories
                )} cal`}
              />
            ))}
          </div>

          {/* Only drawn once the day has gone over — until then the goal is the
              end of the track and needs no marker. */}
          {status === "over" && (
            <span
              aria-hidden="true"
              className="absolute top-0 h-full w-0.5 bg-ink"
              style={{ left: `${goalMarkerPercent}%` }}
            />
          )}
        </div>

        <p className="mt-2 text-xs text-ink-faint">
          {isEmpty
            ? "Nothing logged yet — your day starts here."
            : status === "over"
              ? "The dark line marks your goal."
              : segments.length === 1
                ? `All from ${MEAL_LABELS[segments[0].mealType].toLowerCase()}.`
                : "Each block is one meal, in the order you ate."}
        </p>
      </div>
    </section>
  );
}
