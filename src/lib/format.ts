import placeholders from "@/data/placeholders.json";
import type { Recipe } from "@/lib/recipes";

/** 45 → "45 min", 60 → "1 hr", 115 → "1 hr 55 min", 240 → "4 hrs". */
export function fmtDuration(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  const hrs = `${h} hr${h > 1 && m === 0 ? "s" : ""}`;
  return m ? `${hrs} ${m} min` : hrs;
}

export const totalMinutes = (r: Recipe) => r.prepMinutes + r.cookMinutes;

/** A quick read of how long a dish takes. */
export function speedOf(r: Recipe): { label: string; tone: "quick" | "medium" | "slow" } {
  const t = totalMinutes(r);
  if (t <= 30) return { label: "Quick", tone: "quick" };
  if (t <= 75) return { label: "Under 1¼ hrs", tone: "medium" };
  if (t >= 180) return { label: "Slow cook", tone: "slow" };
  return { label: fmtDuration(t), tone: "medium" };
}

/** "Nigerian Soup Recipes" → "Soups", "Spaghetti & Noodles Recipes" → "Pasta & Noodles". */
const CATEGORY_NAMES: Record<string, string> = {
  "Nigerian Soup Recipes": "Soups",
  "Rice Recipes": "Rice",
  "Nigerian Rice Recipes": "Rice",
  "Spaghetti & Noodles Recipes": "Pasta & Noodles",
  "Chicken Recipes": "Chicken",
  "Snacks Recipes": "Snacks",
  "Nigerian Snacks Recipes": "Snacks",
  "Stews & Sauces": "Stews & Sauces",
  "Restaurant Specials": "Restaurant Specials",
  "Beans Recipes": "Beans",
  "Plantain Recipes": "Plantain",
  "Nigerian Plantain Recipes": "Plantain",
  "Yam & Cocoyam Recipes": "Yam & Cocoyam",
  "Salad Recipes": "Salads",
  "Drinks Recipes": "Drinks",
  "Fufu Recipes": "Swallows",
  "Small Chops: Finger Foods": "Small Chops",
  "Nigerian Small Chops: Finger Foods": "Small Chops",
  "Breakfast Recipes": "Breakfast",
  "Kids Recipes": "Kids & Babies",
};

export function catLabel(category: string): string {
  if (CATEGORY_NAMES[category]) return CATEGORY_NAMES[category];
  const plain = category.replace(/^Nigerian /, "").replace(/ Recipes$/, "");
  return CATEGORY_NAMES[`${plain} Recipes`] ?? plain;
}

/** Card-sized photo (480px) for lists; the full 1024px photo is for recipe pages. */
export const smallImage = (r: Recipe) =>
  r.image ? r.image.replace("/dishes/", "/dishes/sm/") : undefined;

export const placeholderFor = (slug: string): string | undefined =>
  (placeholders as Record<string, string>)[slug];

/** Light tap feedback on phones that support it. */
export const haptic = (ms = 10) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not supported */
  }
};
