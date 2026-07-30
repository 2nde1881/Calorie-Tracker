import type { Food } from "@/lib/types";

interface FoodCardProps {
  food: Food;
  onAdd: (food: Food) => void;
}

export default function FoodCard({ food, onAdd }: FoodCardProps) {
  return (
    <button
      type="button"
      onClick={() => onAdd(food)}
      className="group flex flex-col gap-1 rounded-xl border border-line bg-card p-3 text-left transition-all hover:-translate-y-px hover:border-brand hover:shadow-sm active:translate-y-0"
    >
      {/* The name leads — you scan this grid looking for a food, not for a
          number. The calorie figure is the confirmation, so it sits second and
          shares a line with the serving it belongs to. */}
      <span className="line-clamp-2 text-sm font-medium leading-snug text-ink">
        {food.name}
      </span>
      <span className="flex items-baseline justify-between gap-2">
        <span className="truncate text-xs text-ink-soft">
          {food.servingSize}
        </span>
        <span className="num shrink-0 text-xs font-semibold text-ink-soft transition-colors group-hover:text-brand">
          {food.calories} cal
        </span>
      </span>
    </button>
  );
}
