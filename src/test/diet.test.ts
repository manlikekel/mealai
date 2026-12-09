import { describe, expect, it } from "vitest";
import { baseServings, matchesDiet, niceNumber, scaleLine } from "@/lib/diet";
import { recipes, type Recipe } from "@/lib/recipes";

const r = (
  ingredients: string[],
  directions: string[] = [],
  extra: Partial<Recipe> = {},
): Recipe => ({
  slug: "x",
  title: "x",
  category: "Soup",
  page: 1,
  description: "",
  servings: "4 people",
  prepMinutes: 10,
  cookMinutes: 30,
  difficulty: "Easy",
  mealTimes: ["lunch"],
  keyIngredients: [],
  ingredients,
  beforeYouCook: [],
  directions,
  tips: [],
  ...extra,
});

describe("diet filters", () => {
  it("spots meat, fish and frying", () => {
    expect(matchesDiet(r(["500g beef", "2 onions"]), "no-beef")).toBe(false);
    expect(matchesDiet(r(["2 tbsp ground crayfish"]), "vegetarian")).toBe(false);
    expect(matchesDiet(r(["2 tbsp ground crayfish"]), "meat-free")).toBe(true);
    expect(matchesDiet(r(["3 eggs", "1 cup milk"]), "vegetarian")).toBe(true);
    expect(matchesDiet(r(["8 pieces Nigerian Suya"]), "vegetarian")).toBe(false);
    expect(matchesDiet(r(["yam"], ["Deep fry till golden"]), "no-frying")).toBe(false);
    expect(matchesDiet(r(["yam"], [], { prepMinutes: 10, cookMinutes: 30 }), "quick")).toBe(true);
  });
  it("leaves real choices in the cookbook", () => {
    expect(recipes.filter((x) => matchesDiet(x, "vegetarian")).length).toBeGreaterThan(5);
  });
});

describe("portion scaling", () => {
  it("reads the base servings", () => {
    expect(baseServings("4 people")).toBe(4);
    expect(baseServings("7 buns (3–4 people)")).toBe(4);
    expect(baseServings("6 doughnuts")).toBe(6);
  });
  it("scales quantities but not ages or times", () => {
    expect(scaleLine("2 cups rice", 0.5)).toBe("1 cups rice");
    expect(scaleLine("100g (3.5 oz) chicken breast", 2)).toBe("200g (7 oz) chicken breast");
    expect(scaleLine("1/2 tsp salt", 2)).toBe("1 tsp salt");
    expect(scaleLine("A pinch of salt (from 12 months)", 2)).toBe(
      "A pinch of salt (from 12 months)",
    );
    expect(niceNumber(1.5)).toBe("1 ½");
    expect(niceNumber(0.33)).toBe("⅓");
  });
});
