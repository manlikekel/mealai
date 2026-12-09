import { describe, expect, it } from "vitest";
import { mealTimeFor, suggestFromPantry, type Recipe } from "@/lib/recipes";

const r = (slug: string, keys: string[], meals: string[]): Recipe => ({
  slug,
  title: slug,
  category: "x",
  page: 1,
  description: "",
  servings: "",
  prepMinutes: 0,
  cookMinutes: 0,
  difficulty: "Easy",
  mealTimes: meals,
  keyIngredients: keys,
  ingredients: [],
  beforeYouCook: [],
  directions: [],
  tips: [],
});

describe("meal time", () => {
  it("maps the hour to breakfast, lunch and dinner", () => {
    expect(mealTimeFor(8)).toBe("breakfast");
    expect(mealTimeFor(13)).toBe("lunch");
    expect(mealTimeFor(19)).toBe("dinner");
  });
});

describe("pantry suggestions", () => {
  const list = [
    r("akara", ["beans", "onions", "pepper"], ["breakfast"]),
    r("jollof", ["rice", "tomatoes", "onions"], ["dinner"]),
  ];
  it("uses what I have at home", () => {
    const out = suggestFromPantry(["Rice", "tomatoes"], "dinner", list);
    expect(out[0]?.recipe.slug).toBe("jollof");
    expect(out.find((s) => s.recipe.slug === "akara")).toBeUndefined();
  });
  it("prefers dishes suited to the time of day when matches tie", () => {
    expect(suggestFromPantry(["onions"], "breakfast", list)[0]?.recipe.slug).toBe("akara");
    expect(suggestFromPantry(["onions"], "dinner", list)[0]?.recipe.slug).toBe("jollof");
  });
});
