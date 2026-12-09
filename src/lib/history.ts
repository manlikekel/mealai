import type { MealTime, Recipe } from "@/lib/recipes";
import { dailyPick, mix } from "@/lib/recipes";
import { useStoredList } from "@/lib/store";

/* ---------- "I cooked this" log: entries "YYYY-MM-DD|slug" ---------- */

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const daysSince = (iso: string, now = new Date()) => {
  const [y, m, d] = iso.split("-").map(Number);
  const then = new Date(y!, (m ?? 1) - 1, d ?? 1);
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((base.getTime() - then.getTime()) / 86400000);
};

export function useCooked() {
  const { items, ready, set } = useStoredList("obe.cooked.v1");
  const log = items
    .map((e) => {
      const [date, slug] = e.split("|");
      return { date: date ?? "", slug: slug ?? "" };
    })
    .filter((e) => e.date && e.slug)
    .sort((a, b) => b.date.localeCompare(a.date));
  const last = (slug: string) => log.find((e) => e.slug === slug)?.date;
  return {
    ready,
    log,
    last,
    timesCooked: (slug: string) => log.filter((e) => e.slug === slug).length,
    cookedToday: (slug: string) => last(slug) === today(),
    markCooked: (slug: string) =>
      set((prev) =>
        prev.includes(`${today()}|${slug}`) ? prev : [...prev, `${today()}|${slug}`].slice(-500),
      ),
    undoToday: (slug: string) => set((prev) => prev.filter((e) => e !== `${today()}|${slug}`)),
    recent: (days: number) =>
      new Set(log.filter((e) => daysSince(e.date) <= days).map((e) => e.slug)),
  };
}

/* ---------- Ratings "slug|1-5" and private notes "slug|text" ---------- */

export function useRatings() {
  const { items, set } = useStoredList("obe.ratings.v1");
  const map = new Map(items.map((e) => [e.split("|")[0] ?? "", Number(e.split("|")[1]) || 0]));
  return {
    rating: (slug: string) => map.get(slug) ?? 0,
    all: map,
    rate: (slug: string, stars: number) =>
      set((prev) => [
        ...prev.filter((e) => !e.startsWith(`${slug}|`)),
        ...(stars ? [`${slug}|${stars}`] : []),
      ]),
  };
}

export function useNotes() {
  const { items, set } = useStoredList("obe.notes.v1");
  const map = new Map(
    items.map((e) => {
      const i = e.indexOf("|");
      return [e.slice(0, i), e.slice(i + 1)] as const;
    }),
  );
  return {
    note: (slug: string) => map.get(slug) ?? "",
    save: (slug: string, text: string) =>
      set((prev) => [
        ...prev.filter((e) => !e.startsWith(`${slug}|`)),
        ...(text.trim() ? [`${slug}|${text.trim().slice(0, 1000)}`] : []),
      ]),
  };
}

/**
 * Personal daily pick: skips dishes cooked in the last 10 days and dishes rated 1–2 stars,
 * and gives extra weight to dishes rated 4–5 stars or saved as favourites.
 * Falls back to the plain daily pick if filtering leaves nothing.
 */
export function personalPick(
  meal: MealTime,
  date: Date,
  pool: Recipe[],
  seed: number,
  taste: { recent: Set<string>; ratings: Map<string, number>; favorites: string[] },
): Recipe | undefined {
  const base = pool.filter(
    (r) =>
      r.mealTimes.includes(meal) &&
      !r.category.startsWith("Kids") &&
      !taste.recent.has(r.slug) &&
      (taste.ratings.get(r.slug) ?? 3) >= 3,
  );
  if (!base.length) return dailyPick(meal, date, pool, seed);
  const weighted = base.flatMap((r) => {
    const stars = taste.ratings.get(r.slug) ?? 0;
    const w = stars >= 4 ? 3 : taste.favorites.includes(r.slug) ? 2 : 1;
    return Array.from({ length: w }, () => r);
  });
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000);
  return weighted[mix(day, seed, meal.charCodeAt(0), meal.length) % weighted.length];
}
