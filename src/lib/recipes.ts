import data from "@/data/recipes.json";

export type MealTime = "breakfast" | "lunch" | "dinner" | "snack";
export type Recipe = {
  slug: string;
  title: string;
  category: string;
  page: number;
  description: string;
  servings: string;
  prepMinutes: number;
  cookMinutes: number;
  difficulty: string;
  mealTimes: string[];
  keyIngredients: string[];
  ingredients: string[];
  beforeYouCook: string[];
  directions: string[];
  tips: string[];
  image?: string;
};

export const recipes = data as Recipe[];
/** Categories in book order, with the kids & babies section last. */
export const categories = Array.from(new Set(recipes.map((r) => r.category))).sort(
  (a, b) => Number(a.startsWith("Kids")) - Number(b.startsWith("Kids")),
);
export const getRecipe = (slug: string) => recipes.find((r) => r.slug === slug);

export function mealTimeFor(hour: number): MealTime {
  if (hour >= 5 && hour < 11) return "breakfast";
  if (hour >= 11 && hour < 16) return "lunch";
  if (hour >= 16 && hour < 22) return "dinner";
  return "snack";
}

export const mealLabel: Record<MealTime, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Late-night bite",
};

/** Mixes numbers into a well-spread 32-bit hash (so nearby seeds give unrelated picks). */
export function mix(...parts: number[]): number {
  let h = 2166136261;
  for (const p of parts) {
    h ^= p | 0;
    h = Math.imul(h, 16777619);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
  }
  return h >>> 0;
}

/**
 * Daily pick for a meal. Stable for the whole day, different on each device (seed),
 * and changes again when the cook taps shuffle (the seed changes).
 */
export function dailyPick(
  meal: MealTime,
  date: Date,
  list: Recipe[] = recipes,
  seed = 0,
): Recipe | undefined {
  const pool = list.filter((r) => r.mealTimes.includes(meal) && !r.category.startsWith("Kids"));
  if (pool.length === 0) return undefined;
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000);
  return pool[mix(day, seed, meal.charCodeAt(0), meal.length) % pool.length];
}

const norm = (s: string) => s.toLowerCase().trim().replace(/s$/, "");

export type Suggestion = { recipe: Recipe; have: string[]; missing: string[]; score: number };

/** Rank recipes by how many of their key ingredients the user has, favouring the current meal time. */
export function suggestFromPantry(
  pantry: string[],
  meal: MealTime,
  list: Recipe[] = recipes,
): Suggestion[] {
  const items = pantry.map(norm).filter(Boolean);
  if (items.length === 0) return [];
  const has = (k: string) => {
    const n = norm(k);
    return items.some((p) => n.includes(p) || p.includes(n));
  };
  return list
    .filter((r) => r.keyIngredients.length > 0)
    .map((recipe) => {
      const have = recipe.keyIngredients.filter(has);
      const missing = recipe.keyIngredients.filter((k) => !has(k));
      const coverage = have.length / recipe.keyIngredients.length;
      const timeBonus = recipe.mealTimes.includes(meal) ? 0.35 : 0;
      return { recipe, have, missing, score: coverage + timeBonus };
    })
    .filter((s) => s.have.length > 0)
    .sort((a, b) => b.score - a.score || a.missing.length - b.missing.length);
}
