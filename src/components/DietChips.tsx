import { Leaf } from "lucide-react";
import { diets, useDiet } from "@/lib/diet";

/** Diet choices, remembered on this device and applied across Today, Recipes, My kitchen and the planner. */
export function DietChips({ compact = false }: { compact?: boolean }) {
  const { diet, toggle, clear } = useDiet();
  return (
    <div className={compact ? "" : "rounded-2xl bg-secondary/60 p-3"}>
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <span className="inline-flex shrink-0 items-center gap-1 text-sm text-muted-foreground">
          <Leaf className="h-4 w-4" /> Diet
        </span>
        {diets.map((d) => {
          const on = diet.includes(d.key);
          return (
            <button
              key={d.key}
              title={d.hint}
              aria-pressed={on}
              onClick={() => toggle(d.key)}
              className={`shrink-0 rounded-full border px-3 py-1 text-sm transition ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary"}`}
            >
              {d.label}
            </button>
          );
        })}
        {diet.length > 0 && (
          <button
            onClick={clear}
            className="shrink-0 px-2 text-sm text-muted-foreground underline-offset-2 hover:underline"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
