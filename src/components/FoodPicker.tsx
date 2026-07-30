"use client";

import { useMemo, useState } from "react";
import { FOOD_CATALOG } from "@/lib/food-catalog";
import type { Food } from "@/lib/types";
import FoodCard from "./FoodCard";

interface FoodPickerProps {
  onAddFood: (food: Food) => void;
}

export default function FoodPicker({ onAddFood }: FoodPickerProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredFoods = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return FOOD_CATALOG;
    return FOOD_CATALOG.filter((food) =>
      food.name.toLowerCase().includes(term)
    );
  }, [searchTerm]);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
        >
          <circle cx="7" cy="7" r="4.5" />
          <path d="M10.5 10.5L14 14" />
        </svg>
        <input
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search 25 common foods"
          aria-label="Search foods"
          className="w-full rounded-xl border border-line bg-sunken py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:bg-card focus:outline-none"
        />
      </div>

      {filteredFoods.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong px-4 py-8 text-center">
          <p className="text-sm font-medium text-ink">
            No food matches &ldquo;{searchTerm}&rdquo;
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            Try the Describe tab — type it in your own words and Gemini will
            estimate it.
          </p>
        </div>
      ) : (
        // The catalog is 25 items — laid out flat it buries the log under a
        // wall of cards. Capped and scrolled, the panel keeps a fixed footprint
        // and search stays the way you get to anything past the first few.
        <div className="-mr-1 max-h-72 overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {filteredFoods.map((food) => (
              <FoodCard key={food.id} food={food} onAdd={onAddFood} />
            ))}
          </div>
        </div>
      )}

      <p className="text-xs text-ink-faint">
        {filteredFoods.length === FOOD_CATALOG.length
          ? `${FOOD_CATALOG.length} foods · tap one to log it`
          : `${filteredFoods.length} of ${FOOD_CATALOG.length} foods`}
      </p>
    </div>
  );
}
