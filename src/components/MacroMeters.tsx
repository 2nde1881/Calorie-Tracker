import type { Goals, Totals } from "@/lib/types";

interface MacroMetersProps {
  totals: Totals;
  goals: Goals;
}

const MACROS = [
  { key: "protein", label: "Protein", color: "var(--protein)" },
  { key: "carbs", label: "Carbs", color: "var(--carbs)" },
  { key: "fat", label: "Fat", color: "var(--fat)" },
] as const;

/**
 * Macros get their own hues rather than the goal's green/amber/red, because
 * "80% of your protein target" is progress, not a warning — reusing the status
 * ramp here would make a good protein day look like a problem.
 */
export default function MacroMeters({ totals, goals }: MacroMetersProps) {
  return (
    <section
      aria-label="Macros against your daily targets"
      className="rounded-card border border-line bg-card p-5 sm:p-6"
    >
      <h2 className="eyebrow">Macros</h2>
      <dl className="mt-4 grid gap-4 sm:grid-cols-3 sm:gap-6">
        {MACROS.map(({ key, label, color }) => {
          const value = Math.round(totals[key]);
          const target = goals[key];
          const percent = target > 0 ? Math.min(100, (value / target) * 100) : 0;
          const isOver = target > 0 && value > target;

          return (
            <div key={key}>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-sm font-medium text-ink">{label}</dt>
                <dd className="num text-sm text-ink-soft">
                  <span className="font-semibold text-ink">{value}</span>
                  <span className="text-ink-faint"> / {target}g</span>
                </dd>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-sunken ring-1 ring-inset ring-line">
                <div
                  className="h-full rounded-full transition-[width] duration-500 ease-out"
                  style={{ width: `${percent}%`, background: color }}
                />
              </div>
              {isOver && (
                <p className="mt-1 text-xs text-ink-faint">
                  {value - target}g over target
                </p>
              )}
            </div>
          );
        })}
      </dl>
    </section>
  );
}
