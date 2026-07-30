"use client";

import { useState } from "react";
import { lookupNutritionByText } from "@/lib/api-client";
import type { NutritionEstimate } from "@/lib/nutrition";
import type { Food } from "@/lib/types";
import ErrorNotice from "./ErrorNotice";
import NutritionResults from "./NutritionResults";
import Spinner from "./Spinner";

interface TextLookupFormProps {
  onAddFoods: (foods: Food[]) => void;
}

const EXAMPLES = [
  "two scrambled eggs on sourdough",
  "chicken burrito bowl with guac",
  "large latte and a blueberry muffin",
];

export default function TextLookupForm({ onAddFoods }: TextLookupFormProps) {
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<NutritionEstimate | null>(null);

  async function runLookup(text: string = description) {
    if (text.trim().length === 0) return;
    setIsLoading(true);
    setError(null);
    setEstimate(null);
    try {
      setEstimate(await lookupNutritionByText(text));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  }

  function reset() {
    setDescription("");
    setEstimate(null);
    setError(null);
  }

  return (
    <div className="flex flex-col gap-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runLookup();
        }}
        className="flex flex-col gap-3"
      >
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          disabled={isLoading}
          aria-label="Describe what you ate"
          placeholder="Describe what you ate — portions help, but a rough guess is fine."
          className="w-full resize-y rounded-xl border border-line bg-sunken px-3.5 py-3 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:bg-card focus:outline-none disabled:opacity-60"
        />

        {/* Examples double as one-tap input — the fastest way to show what
            "describe a meal" actually accepts is to let someone run one. */}
        {description.length === 0 && !isLoading && !estimate && (
          <div className="flex flex-wrap gap-1.5">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => {
                  setDescription(example);
                  void runLookup(example);
                }}
                className="rounded-full border border-line bg-card px-2.5 py-1 text-xs text-ink-soft transition-colors hover:border-brand hover:text-brand"
              >
                {example}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={isLoading || description.trim().length === 0}
            // Disabled goes to a flat neutral rather than a faded teal — a
            // washed-out brand colour reads as a rendering fault, not as "not
            // yet".
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-ink transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-sunken disabled:text-ink-faint"
          >
            Estimate nutrition
          </button>
        </div>
      </form>

      {isLoading && (
        <p className="flex items-center gap-2 rounded-xl bg-sunken px-3.5 py-3 text-sm text-ink-soft">
          <Spinner />
          Reading your meal…
        </p>
      )}

      {error && <ErrorNotice message={error} onRetry={() => void runLookup()} />}

      {estimate && (
        <NutritionResults
          estimate={estimate}
          onConfirm={(foods) => {
            onAddFoods(foods);
            reset();
          }}
          onDiscard={() => setEstimate(null)}
        />
      )}
    </div>
  );
}
