"use client";

import { useEffect, useId, useRef, useState } from "react";
import { DEFAULT_GOALS, GOAL_LIMITS } from "@/lib/goals";
import type { Goals } from "@/lib/types";

interface GoalEditorProps {
  goals: Goals;
  open: boolean;
  onClose: () => void;
  onSave: (goals: Goals) => void;
}

const FIELDS = [
  { key: "calories", label: "Daily calories", unit: "cal" },
  { key: "protein", label: "Protein", unit: "g" },
  { key: "carbs", label: "Carbs", unit: "g" },
  { key: "fat", label: "Fat", unit: "g" },
] as const;

/**
 * A native <dialog>, so focus trapping, Escape, and the backdrop are the
 * browser's job rather than four more effects to keep correct.
 */
export default function GoalEditor({
  goals,
  open,
  onClose,
  onSave,
}: GoalEditorProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formId = useId();
  const [draft, setDraft] = useState<Goals>(goals);

  // Reset the draft each time the dialog opens, so a cancelled edit doesn't
  // linger into the next one. Adjusted during render rather than in an effect
  // — React re-runs this component before committing, with no extra paint.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(goals);
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function setField(key: keyof Goals, raw: string) {
    setDraft((prev) => ({ ...prev, [key]: raw === "" ? 0 : Number(raw) }));
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        // Clicking the backdrop lands on the dialog element itself.
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby={`${formId}-title`}
      className="m-auto w-[calc(100vw-2rem)] max-w-sm rounded-card border border-line bg-card p-0 text-ink backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(draft);
        }}
        className="flex flex-col gap-5 p-5"
      >
        <div>
          <h2 id={`${formId}-title`} className="text-base font-semibold">
            Daily goals
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            Your targets for a full day. The gauge turns amber at 85% and red
            once you pass your calorie goal.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {FIELDS.map(({ key, label, unit }) => (
            <div key={key} className="flex items-center justify-between gap-3">
              <label
                htmlFor={`${formId}-${key}`}
                className="text-sm text-ink-soft"
              >
                {label}
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id={`${formId}-${key}`}
                  type="number"
                  inputMode="numeric"
                  min={GOAL_LIMITS[key].min}
                  max={GOAL_LIMITS[key].max}
                  value={draft[key]}
                  onChange={(e) => setField(key, e.target.value)}
                  className="num w-24 rounded-lg border border-line bg-sunken px-2.5 py-1.5 text-right text-sm font-medium text-ink focus:border-brand focus:outline-none"
                />
                <span className="w-6 text-xs text-ink-faint">{unit}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
          <button
            type="button"
            onClick={() => setDraft(DEFAULT_GOALS)}
            className="text-xs font-medium text-ink-soft underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            Reset to default
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink-soft transition-colors hover:bg-sunken hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-brand px-4 py-1.5 text-sm font-medium text-brand-ink transition-colors hover:bg-brand-hover"
            >
              Save goals
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
