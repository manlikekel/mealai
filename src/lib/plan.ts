import { recipes, type MealTime, type Recipe } from "@/lib/recipes";
import { useStoredList } from "@/lib/store";

export type PlanMeal = Exclude<MealTime, "snack">;
export const planMeals: PlanMeal[] = ["breakfast", "lunch", "dinner"];

/** Local calendar date as YYYY-MM-DD (not UTC, so late evenings don't jump a day). */
export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function weekDays(offsetWeeks = 0, from = new Date()): Date[] {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const dow = (start.getDay() + 6) % 7; // Monday = 0
  start.setDate(start.getDate() - dow + offsetWeeks * 7);
  return Array.from(
    { length: 7 },
    (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
  );
}

/** Plan entries are stored as "YYYY-MM-DD|meal|slug". One dish per meal slot. */
export function usePlan() {
  const { items, ready, set } = useStoredList("obe.plan.v1");
  const map = new Map<string, Recipe>();
  for (const e of items) {
    const [d, m, slug] = e.split("|");
    const r = recipes.find((x) => x.slug === slug);
    if (d && m && r) map.set(`${d}|${m}`, r);
  }
  const put = (prev: string[], day: string, meal: PlanMeal, slug: string) => [
    ...prev.filter((e) => !e.startsWith(`${day}|${meal}|`)),
    `${day}|${meal}|${slug}`,
  ];
  return {
    ready,
    get: (day: string, meal: PlanMeal) => map.get(`${day}|${meal}`),
    assign: (day: string, meal: PlanMeal, slug: string) =>
      set((prev) => put(prev, day, meal, slug)),
    remove: (day: string, meal: PlanMeal) =>
      set((prev) => prev.filter((e) => !e.startsWith(`${day}|${meal}|`))),
    fill: (entries: { day: string; meal: PlanMeal; slug: string }[]) =>
      set((prev) => entries.reduce((acc, e) => put(acc, e.day, e.meal, e.slug), prev)),
    clearDays: (days: string[]) =>
      set((prev) => prev.filter((e) => !days.some((d) => e.startsWith(`${d}|`)))),
    countFor: (days: string[]) =>
      items.filter((e) => days.some((d) => e.startsWith(`${d}|`))).length,
  };
}

/** Variety-first auto plan: no dish repeats in the week where the pool allows it. */
export function autoPlan(days: string[], pool: Recipe[], seed: number) {
  const used = new Set<string>();
  const out: { day: string; meal: PlanMeal; slug: string }[] = [];
  days.forEach((day, di) => {
    planMeals.forEach((meal, mi) => {
      const options = pool.filter(
        (r) =>
          r.mealTimes.includes(meal) &&
          !r.category.startsWith("Kids") &&
          !/drinks/i.test(r.category),
      );
      if (!options.length) return;
      const fresh = options.filter((r) => !used.has(r.slug));
      const list = fresh.length ? fresh : options;
      const pick = list[(seed * 7 + di * 31 + mi * 13) % list.length]!;
      used.add(pick.slug);
      out.push({ day, meal, slug: pick.slug });
    });
  });
  return out;
}
