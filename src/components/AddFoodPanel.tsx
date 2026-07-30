"use client";

import { useState } from "react";
import type { Food, MealType } from "@/lib/types";
import FoodPicker from "./FoodPicker";
import MealPicker from "./MealPicker";
import PhotoLookupForm from "./PhotoLookupForm";
import TextLookupForm from "./TextLookupForm";

const TABS = [
  { id: "quick", label: "Quick add" },
  { id: "describe", label: "Describe" },
  { id: "photo", label: "Photo" },
] as const;

type TabId = (typeof TABS)[number]["id"];

interface AddFoodPanelProps {
  mealType: MealType;
  onMealTypeChange: (mealType: MealType) => void;
  onAddFood: (food: Food) => void;
  onAddFoods: (foods: Food[]) => void;
}

export default function AddFoodPanel({
  mealType,
  onMealTypeChange,
  onAddFood,
  onAddFoods,
}: AddFoodPanelProps) {
  const [activeTab, setActiveTab] = useState<TabId>("quick");

  return (
    <section
      aria-label="Add food"
      className="flex flex-col gap-4 rounded-card border border-line bg-card p-4 sm:p-5"
    >
      <MealPicker value={mealType} onChange={onMealTypeChange} />

      {/* Segmented control: the inset track is what signals "these are all
          clickable", so an unselected tab still reads as a control, not a label. */}
      <div
        role="tablist"
        aria-label="How to add food"
        className="flex gap-1 rounded-xl bg-sunken p-1 ring-1 ring-inset ring-line"
      >
        {TABS.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={
                isActive
                  ? "flex-1 rounded-lg bg-card px-3 py-2 text-sm font-medium text-ink shadow-sm ring-1 ring-line transition-colors"
                  : "flex-1 rounded-lg px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:text-ink"
              }
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`panel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
      >
        {activeTab === "quick" && <FoodPicker onAddFood={onAddFood} />}
        {activeTab === "describe" && <TextLookupForm onAddFoods={onAddFoods} />}
        {activeTab === "photo" && <PhotoLookupForm onAddFoods={onAddFoods} />}
      </div>
    </section>
  );
}
