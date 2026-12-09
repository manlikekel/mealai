import { describe, expect, it } from "vitest";
import { guideFor } from "@/data/ingredients";
import { personalPick } from "@/lib/history";
import { translate } from "@/lib/i18n";
import { recipes } from "@/lib/recipes";
import { prepFor, reminderIcs } from "@/lib/reminders";

const date = new Date(2026, 11, 9, 12);
const lunch = recipes.filter(
  (r) => r.mealTimes.includes("lunch") && !r.category.startsWith("Kids"),
);

describe("personal daily picks", () => {
  it("skips dishes cooked recently and dishes rated low", () => {
    const first = personalPick("lunch", date, recipes, 42, {
      recent: new Set(),
      ratings: new Map(),
      favorites: [],
    })!;
    const again = personalPick("lunch", date, recipes, 42, {
      recent: new Set([first.slug]),
      ratings: new Map(),
      favorites: [],
    })!;
    expect(again.slug).not.toBe(first.slug);
    const disliked = personalPick("lunch", date, recipes, 42, {
      recent: new Set(),
      ratings: new Map([[first.slug, 1]]),
      favorites: [],
    })!;
    expect(disliked.slug).not.toBe(first.slug);
  });
  it("gives different devices different menus", () => {
    const picks = new Set(
      [1, 2, 3, 4, 5, 6, 7, 8].map(
        (seed) =>
          personalPick("lunch", date, recipes, seed * 1000003, {
            recent: new Set(),
            ratings: new Map(),
            favorites: [],
          })!.slug,
      ),
    );
    expect(picks.size).toBeGreaterThan(3);
  });
  it("leans towards dishes rated 4–5 stars", () => {
    const loved = lunch[0]!.slug;
    let hits = 0;
    for (let s = 0; s < 400; s++)
      if (
        personalPick("lunch", date, recipes, s * 7919, {
          recent: new Set(),
          ratings: new Map([[loved, 5]]),
          favorites: [],
        })!.slug === loved
      )
        hits++;
    expect(hits / 400).toBeGreaterThan(1.5 / lunch.length);
  });
});

describe("prep reminders", () => {
  it("finds night-before prep in recipes", () => {
    const jollof = recipes.find((r) => r.slug === "nigerian-jollof-rice")!;
    expect(prepFor(jollof).some((p) => p.kind === "defrost")).toBe(true);
    const ics = reminderIcs(prepFor(jollof), new Date(2026, 11, 9, 20));
    expect(ics).toContain("BEGIN:VALARM");
    expect(ics).toContain("SUMMARY:Kitchen prep for tomorrow");
  });
});

describe("ingredient guide and languages", () => {
  it("links recipe ingredients to the guide", () => {
    expect(guideFor(["2 cups egusi", "Ugu leaves", "Ground crayfish"]).map((g) => g.id)).toEqual(
      expect.arrayContaining(["egusi", "ugu", "crayfish"]),
    );
  });
  it("translates and falls back to English", () => {
    expect(translate("yo", "nav.today")).toBe("Òní");
    expect(translate("ha", "greet.morning")).toBe("Barka da safiya");
    expect(translate("ig", "recipes.clearFilters")).toBe("Clear filters");
    expect(translate("pcm", "home.youCanMake", { meal: "lunch" })).toBe(
      "You fit cook dis one for lunch",
    );
  });
});
