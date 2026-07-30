import type { LogEntry } from "@/lib/types";

interface EntryCardProps {
  entry: LogEntry;
  onRemove: (id: number) => void;
}

/** Optimistic rows carry a negative id — they're in the log, not yet in the DB. */
function isPending(entry: LogEntry): boolean {
  return entry.id < 0;
}

export default function EntryCard({ entry, onRemove }: EntryCardProps) {
  const pending = isPending(entry);
  const macros = [
    { label: "P", value: entry.protein * entry.quantity, color: "text-protein" },
    { label: "C", value: entry.carbs * entry.quantity, color: "text-carbs" },
    { label: "F", value: entry.fat * entry.quantity, color: "text-fat" },
  ];

  return (
    <li
      className={`animate-entry-in group flex items-center gap-3 rounded-card border border-line bg-card px-3.5 py-3 transition-colors hover:border-line-strong ${
        pending ? "opacity-60" : ""
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">
          {entry.foodName}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-soft">
          <span>
            {entry.quantity === 1
              ? entry.servingSize
              : `${entry.quantity} × ${entry.servingSize}`}
          </span>
          <span aria-hidden="true" className="text-ink-faint">
            ·
          </span>
          {macros.map((m) => (
            <span key={m.label} className="num">
              <span className={m.color}>{m.label}</span>
              <span className="text-ink-soft"> {Math.round(m.value)}g</span>
            </span>
          ))}
        </p>
      </div>

      <span className="num shrink-0 text-sm font-semibold text-ink">
        {Math.round(entry.calories * entry.quantity).toLocaleString()}
        <span className="ml-1 text-xs font-normal text-ink-faint">cal</span>
      </span>

      {/* Always present on touch, revealed on hover for pointers — a remove
          button that only exists on hover is a remove button phones can't find. */}
      <button
        type="button"
        onClick={() => onRemove(entry.id)}
        disabled={pending}
        aria-label={`Remove ${entry.foodName}`}
        className="shrink-0 rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-over-tint hover:text-over disabled:pointer-events-none disabled:opacity-30 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
      >
        <svg
          viewBox="0 0 16 16"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        >
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </li>
  );
}
