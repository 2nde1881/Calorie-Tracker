"use client";

import { useState } from "react";
import { nutritionItemToFood, type NutritionEstimate } from "@/lib/nutrition";
import type { Food } from "@/lib/types";

interface NutritionResultsProps {
  estimate: NutritionEstimate;
  onConfirm: (foods: Food[]) => void;
  onDiscard: () => void;
}

/**
 * The confirm step shared by both AI paths: an estimate is never logged until
 * the user approves it. A photo often identifies several foods, so each item is
 * individually selectable (all checked by default).
 */
export default function NutritionResults({
  estimate,
  onConfirm,
  onDiscard,
}: NutritionResultsProps) {
  const [selected, setSelected] = useState<boolean[]>(() =>
    estimate.items.map(() => true)
  );

  function toggle(index: number) {
    setSelected((prev) => prev.map((v, i) => (i === index ? !v : v)));
  }

  const selectedItems = estimate.items.filter((_, i) => selected[i]);
  const totals = selectedItems.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  if (estimate.items.length === 0) {
    return (
      <div className="rounded-card border border-dashed border-line-strong px-4 py-6 text-center">
        <p className="text-sm font-medium text-ink">No food identified</p>
        <p className="mx-auto mt-1 max-w-xs text-sm text-ink-soft">
          Add more detail — what it was, roughly how much — and try again.
        </p>
        <button
          type="button"
          onClick={onDiscard}
          className="mt-3 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-sunken"
        >
          Start over
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-card border border-brand/30 bg-brand-tint/40 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h4 className="eyebrow text-brand">Estimate</h4>
        <p className="text-xs text-ink-soft">
          {estimate.items.length === 1
            ? "1 food found"
            : `${estimate.items.length} foods found`}
        </p>
      </div>

      <p className="text-sm text-ink-soft">
        {estimate.items.length === 1
          ? "Check it looks right, then add it to your log."
          : "Uncheck anything you didn't eat, then add the rest."}
      </p>

      <ul className="flex flex-col gap-1.5">
        {estimate.items.map((item, index) => (
          <li key={`${item.name}-${index}`}>
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border bg-card px-3 py-2.5 transition-colors ${
                selected[index]
                  ? "border-line"
                  : "border-line opacity-50 hover:opacity-75"
              }`}
            >
              <input
                type="checkbox"
                checked={selected[index]}
                onChange={() => toggle(index)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--brand)]"
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-medium text-ink">
                    {item.name}
                  </span>
                  <span className="num shrink-0 text-sm font-semibold text-ink">
                    {Math.round(item.calories)}
                    <span className="ml-1 text-xs font-normal text-ink-faint">
                      cal
                    </span>
                  </span>
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-ink-soft">
                  <span>{item.servingSize}</span>
                  <span aria-hidden="true" className="text-ink-faint">
                    ·
                  </span>
                  <span className="num">
                    <span className="text-protein">P</span>{" "}
                    {Math.round(item.protein)}g
                  </span>
                  <span className="num">
                    <span className="text-carbs">C</span>{" "}
                    {Math.round(item.carbs)}g
                  </span>
                  <span className="num">
                    <span className="text-fat">F</span> {Math.round(item.fat)}g
                  </span>
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand/20 pt-3">
        <p className="text-xs text-ink-soft">
          Adding{" "}
          <span className="num font-semibold text-ink">
            {Math.round(totals.calories).toLocaleString()} cal
          </span>{" "}
          · P{Math.round(totals.protein)}g · C{Math.round(totals.carbs)}g · F
          {Math.round(totals.fat)}g
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDiscard}
            className="rounded-lg border border-line bg-card px-3 py-1.5 text-sm font-medium text-ink-soft transition-colors hover:text-ink"
          >
            Discard
          </button>
          <button
            type="button"
            disabled={selectedItems.length === 0}
            onClick={() =>
              onConfirm(
                estimate.items
                  .map((item, index) => ({ item, index }))
                  .filter(({ index }) => selected[index])
                  .map(({ item, index }) => nutritionItemToFood(item, index))
              )
            }
            className="rounded-lg bg-brand px-4 py-1.5 text-sm font-medium text-brand-ink transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-sunken disabled:text-ink-faint"
          >
            {selectedItems.length === 1
              ? "Add to log"
              : `Add ${selectedItems.length} to log`}
          </button>
        </div>
      </div>
    </div>
  );
}
