"use client";

interface AppHeaderProps {
  today: string;
  isSaving: boolean;
  onEditGoal: () => void;
}

function formatToday(today: string): string {
  // Parse as local midnight — `new Date("2026-07-30")` alone is UTC and can
  // render yesterday's name for anyone west of Greenwich.
  return new Date(`${today}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export default function AppHeader({
  today,
  isSaving,
  onEditGoal,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          {/* The mark is a filled measure — the same idea as the gauge below,
              small enough to work as a favicon-sized lockup. */}
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <rect
                x="4"
                y="9"
                width="16"
                height="6"
                rx="3"
                stroke="var(--brand-ink)"
                strokeWidth="2"
              />
              <path d="M7 9v6" stroke="var(--brand-ink)" strokeWidth="2" />
              <path d="M12 9v6" stroke="var(--brand-ink)" strokeWidth="2" />
            </svg>
          </span>
          <div className="leading-tight">
            <p
              className="text-[15px] font-bold tracking-tight text-ink"
              style={{ fontFamily: "var(--font-archivo)" }}
            >
              Nourish
            </p>
            <p className="text-xs text-ink-soft">
              <time dateTime={today}>{formatToday(today)}</time>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Reserved space, so the header doesn't jump when a save starts. */}
          <span
            aria-live="polite"
            className={`text-xs text-ink-faint transition-opacity duration-200 ${
              isSaving ? "opacity-100" : "opacity-0"
            }`}
          >
            {isSaving ? "Saving…" : ""}
          </span>
          <button
            type="button"
            onClick={onEditGoal}
            className="rounded-lg border border-line bg-card px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-line-strong hover:bg-sunken"
          >
            Goals
          </button>
        </div>
      </div>
    </header>
  );
}
