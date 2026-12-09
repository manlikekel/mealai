import type { Recipe } from "@/lib/recipes";
import { useStoredList } from "@/lib/store";

export type DietKey =
  "no-beef" | "no-fish" | "meat-free" | "vegetarian" | "no-frying" | "kid-friendly" | "quick";

export const diets: { key: DietKey; label: string; hint: string }[] = [
  { key: "no-beef", label: "No beef", hint: "No beef, cow foot, tripe or corned beef" },
  {
    key: "no-fish",
    label: "No fish & seafood",
    hint: "No fish, crayfish, stockfish, periwinkle or snail",
  },
  { key: "meat-free", label: "Meat-free", hint: "No meat or poultry — fish is fine" },
  {
    key: "vegetarian",
    label: "Vegetarian",
    hint: "No meat, poultry, fish or crayfish (eggs and milk are fine)",
  },
  { key: "no-frying", label: "No frying", hint: "Nothing fried or deep-fried" },
  {
    key: "kid-friendly",
    label: "Kid-friendly",
    hint: "Kids' recipes and dishes without hot pepper",
  },
  { key: "quick", label: "Under 45 min", hint: "Ready in 45 minutes or less" },
];

const has = (r: Recipe, re: RegExp) =>
  r.ingredients.some((l) => re.test(l.toLowerCase())) || r.keyIngredients.some((k) => re.test(k));

const BEEF = /\b(beef|cow|tripe|shaki|oxtail|corned|suya|nkwobi)\b/;
const MEAT =
  /\b(beef|cow|tripe|shaki|suya|nkwobi|asun|goat|chicken|meat|liver|offal|sausage|corned|turkey|lamb|oxtail|gizzard|kidney|hen)\b/;
const FISH =
  /\b(fish|crayfish|stockfish|periwinkles?|snails?|prawns?|shrimps?|crab|catfish|mackerel|titus|sardines?)\b/;
const FRY = /deep[- ]?fr|\bfry\b|\bfried\b|\bfrying\b/;
const HOT =
  /\b(scotch bonnet|habanero|chilli|chili|pepper soup)\b|\bpepper\b(?! ?(green|red|bell))/;

export function matchesDiet(r: Recipe, key: DietKey): boolean {
  switch (key) {
    case "no-beef":
      return !has(r, BEEF);
    case "no-fish":
      return !has(r, FISH);
    case "meat-free":
      return !has(r, MEAT);
    case "vegetarian":
      return !has(r, MEAT) && !has(r, FISH);
    case "no-frying":
      return ![...r.beforeYouCook, ...r.directions].some((s) => FRY.test(s.toLowerCase()));
    case "kid-friendly":
      return r.category.startsWith("Kids") || !has(r, HOT);
    case "quick":
      return r.prepMinutes + r.cookMinutes <= 45;
  }
}

export const applyDiets = (list: Recipe[], keys: string[]) =>
  list.filter((r) => keys.every((k) => matchesDiet(r, k as DietKey)));

/** The cook's standing diet choices, remembered on this device and applied across the app. */
export function useDiet() {
  const { items, ready, set } = useStoredList("obe.diet.v1");
  return {
    diet: items,
    ready,
    toggle: (k: DietKey) =>
      set((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k])),
    clear: () => set(() => []),
  };
}

/* ---------- Portion scaling ---------- */

/** Base servings from text like "4 people", "6 doughnuts", "7 buns (3–4 people)". */
export function baseServings(servings: string): number {
  const people = servings.match(
    /(\d+)(?:\s*[–-]\s*(\d+))?\s*(people|persons?|servings?|portions?)/i,
  );
  if (people) return Number(people[2] ?? people[1]);
  const n = servings.match(/\d+/);
  return n ? Number(n[0]) : 4;
}

const FRACTIONS: Record<string, number> = {
  "½": 0.5,
  "¼": 0.25,
  "¾": 0.75,
  "⅓": 1 / 3,
  "⅔": 2 / 3,
  "⅛": 0.125,
};
const NICE: [number, string][] = [
  [0.125, "⅛"],
  [0.25, "¼"],
  [1 / 3, "⅓"],
  [0.5, "½"],
  [2 / 3, "⅔"],
  [0.75, "¾"],
];

export function niceNumber(n: number): string {
  if (n >= 10) return String(Math.round(n));
  const whole = Math.floor(n);
  const frac = n - whole;
  if (frac < 0.06) return String(whole || (n > 0 ? "a little" : 0));
  if (frac > 0.94) return String(whole + 1);
  let best: [number, string] = NICE[0]!;
  for (const f of NICE) if (Math.abs(f[0] - frac) < Math.abs(best[0] - frac)) best = f;
  if (Math.abs(best[0] - frac) > 0.08) return String(Math.round(n * 10) / 10);
  return whole ? `${whole} ${best[1]}` : best[1];
}

/** Scales every quantity in an ingredient line, leaving ages, times and temperatures alone. */
export function scaleLine(line: string, factor: number): string {
  if (factor === 1) return line;
  const re = /(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+))?|([½¼¾⅓⅔⅛])/g;
  return line.replace(
    re,
    (
      match,
      num: string | undefined,
      den: string | undefined,
      uni: string | undefined,
      offset: number,
    ) => {
      const after = line.slice(offset + match.length, offset + match.length + 12).toLowerCase();
      if (/^\s*(months?|years?|minutes?|mins?|hours?|hrs?|°|degrees|inch|cm\b|%)/.test(after))
        return match;
      const value = uni ? FRACTIONS[uni]! : den ? Number(num) / Number(den) : Number(num);
      if (!Number.isFinite(value) || value === 0) return match;
      return niceNumber(value * factor);
    },
  );
}
