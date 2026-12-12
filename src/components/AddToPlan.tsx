import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { dayKey, planMeals, usePlan, type PlanMeal } from "@/lib/plan";
import { mealLabel, type Recipe } from "@/lib/recipes";

/** Bottom sheet (phone) / dialog (desktop) to put a recipe on a day and meal in the planner. */
export function AddToPlan({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const plan = usePlan();
  const today = new Date();
  const days = Array.from(
    { length: 14 },
    (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + i),
  );
  const [day, setDay] = useState(dayKey(today));
  const [meal, setMeal] = useState<PlanMeal>(
    (planMeals.find((m) => recipe.mealTimes.includes(m)) ?? "dinner") as PlanMeal,
  );
  const taken = plan.get(day, meal);

  const save = () => {
    plan.assign(day, meal, recipe.slug);
    const d = days.find((x) => dayKey(x) === day)!;
    toast.success(
      `Planned for ${d.toLocaleDateString(undefined, { weekday: "long" })} ${mealLabel[meal].toLowerCase()}`,
      {
        action: { label: "View plan", onClick: () => (window.location.href = "/plan") },
      },
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl bg-card p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-soft sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Add to meal plan</p>
            <p className="font-display text-2xl leading-tight">{recipe.title}</p>
          </div>
          <button
            aria-label="Close"
            onClick={onClose}
            className="rounded-full p-1.5 hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-5 text-sm font-semibold">Day</p>
        <div className="fade-x no-scrollbar -mx-6 mt-2 flex gap-2 overflow-x-auto px-6 pr-12">
          {days.map((d, i) => {
            const k = dayKey(d);
            const on = k === day;
            return (
              <button
                key={k}
                onClick={() => setDay(k)}
                className={`flex w-14 shrink-0 flex-col items-center rounded-2xl border py-2 transition ${on ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}
              >
                <span className="text-[11px] uppercase">
                  {i === 0 ? "Today" : d.toLocaleDateString(undefined, { weekday: "short" })}
                </span>
                <span className="font-display text-lg">{d.getDate()}</span>
              </button>
            );
          })}
        </div>

        <p className="mt-5 text-sm font-semibold">Meal</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {planMeals.map((m) => (
            <button
              key={m}
              onClick={() => setMeal(m)}
              className={`rounded-full border py-2 text-sm font-medium transition ${meal === m ? "border-ink bg-ink text-ink-foreground" : "border-border"}`}
            >
              {mealLabel[m]}
            </button>
          ))}
        </div>

        {taken && taken.slug !== recipe.slug && (
          <p className="mt-4 rounded-xl bg-secondary px-3 py-2 text-sm">
            This replaces {taken.title}.
          </p>
        )}

        <button
          onClick={save}
          className="mt-6 w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground"
        >
          Add to plan
        </button>
        <Link
          to="/plan"
          className="mt-3 block text-center text-sm text-muted-foreground underline-offset-2 hover:underline"
        >
          Open the weekly planner
        </Link>
      </div>
    </div>
  );
}
