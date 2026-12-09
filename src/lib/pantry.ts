import { useCallback, useEffect, useState } from "react";
import { mealTimeFor, type MealTime } from "@/lib/recipes";

const KEY = "obe.pantry.v1";

/** Quick-add chips, ordered by how often they unlock recipes in the cookbook. */
export const commonIngredients = [
  "pepper",
  "onions",
  "vegetable oil",
  "palm oil",
  "crayfish",
  "beef",
  "fish",
  "chicken",
  "eggs",
  "tomatoes",
  "rice",
  "beans",
  "yam",
  "plantain",
  "flour",
  "sugar",
  "milk",
  "stock cubes",
  "thyme",
  "curry",
  "carrots",
  "spinach",
  "cabbage",
  "potatoes",
  "okra",
  "stockfish",
  "pumpkin leaves",
  "bread",
  "butter",
  "green peas",
  "sausage",
  "coconut",
];

function read(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function write(items: string[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* storage unavailable — keep working in memory */
  }
}

/** The user's kitchen, remembered on this device. Starts empty on the server and hydrates on mount. */
export function usePantry() {
  const [items, setItems] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setItems(read());
    setReady(true);
  }, []);

  const update = useCallback((next: (prev: string[]) => string[]) => {
    setItems((prev) => {
      const out = next(prev);
      write(out);
      return out;
    });
  }, []);

  const add = useCallback(
    (raw: string) => {
      const parts = raw
        .split(/[,\n]/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      if (parts.length === 0) return;
      update((prev) => Array.from(new Set([...prev, ...parts])));
    },
    [update],
  );
  const remove = useCallback(
    (item: string) => update((prev) => prev.filter((p) => p !== item)),
    [update],
  );
  const toggle = useCallback(
    (item: string) =>
      update((prev) => (prev.includes(item) ? prev.filter((p) => p !== item) : [...prev, item])),
    [update],
  );
  const clear = useCallback(() => update(() => []), [update]);

  return { items, ready, add, remove, toggle, clear };
}

/** Current meal time, computed in the browser so it follows the user's clock, not the server's. */
export function useMealTime(): { meal: MealTime; now: Date | null } {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return { meal: now ? mealTimeFor(now.getHours()) : "lunch", now };
}

export function greeting(now: Date | null) {
  if (!now) return "Welcome";
  const h = now.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
