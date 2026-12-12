import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useMemo } from "react";
import { DietChips } from "@/components/DietChips";
import { RecipeCard } from "@/components/RecipeCard";
import { applyDiets, useDiet } from "@/lib/diet";
import { useLang } from "@/lib/i18n";
import { catLabel } from "@/lib/format";
import { categories, mealLabel, recipes, type MealTime } from "@/lib/recipes";

type RecipeSearch = {
  q?: string | undefined;
  category?: string | undefined;
  meal?: MealTime | undefined;
};
const meals: MealTime[] = ["breakfast", "lunch", "dinner", "snack"];

export const Route = createFileRoute("/recipes/")({
  validateSearch: (s: Record<string, unknown>): RecipeSearch => {
    const q = s["q"];
    const category = s["category"];
    const meal = s["meal"];
    return {
      q: typeof q === "string" && q ? q : undefined,
      category:
        typeof category === "string" && categories.includes(category) ? category : undefined,
      meal:
        typeof meal === "string" && (meals as string[]).includes(meal)
          ? (meal as MealTime)
          : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "All recipes — ChopWell" },
      {
        name: "description",
        content:
          "Search and browse authentic Nigerian recipes: soups, stews, rice, snacks, small chops and more.",
      },
    ],
  }),
  component: RecipesPage,
});

function RecipesPage() {
  const { q, category, meal } = Route.useSearch();
  const navigate = Route.useNavigate();

  const { diet } = useDiet();
  const { t } = useLang();
  const list = useMemo(() => {
    const term = (q ?? "").toLowerCase().trim();
    const ordered = [...recipes].sort(
      (a, b) => Number(a.category.startsWith("Kids")) - Number(b.category.startsWith("Kids")),
    );
    return applyDiets(ordered, diet).filter(
      (r) =>
        (!category || r.category === category) &&
        (!meal || r.mealTimes.includes(meal)) &&
        (!term ||
          r.title.toLowerCase().includes(term) ||
          r.category.toLowerCase().includes(term) ||
          r.keyIngredients.some((k) => k.includes(term))),
    );
  }, [q, category, meal, diet]);

  const set = (patch: Partial<RecipeSearch>) =>
    navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true });

  return (
    <main className="mx-auto max-w-6xl px-5 pt-12">
      <h1 className="font-display text-4xl md:text-5xl">{t("recipes.title")}</h1>
      <p className="mt-2 text-muted-foreground">{t("recipes.count", { n: recipes.length })}</p>

      <div className="mt-8 flex flex-col gap-4">
        <DietChips />
        <label className="relative block">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q ?? ""}
            onChange={(e) => set({ q: e.target.value || undefined })}
            placeholder={t("recipes.search")}
            className="w-full rounded-full border border-input bg-card py-3 pl-12 pr-4 text-base outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {meals.map((m) => (
            <button
              key={m}
              onClick={() => set({ meal: meal === m ? undefined : m })}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${meal === m ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-muted"}`}
            >
              {t(`meal.${m}`)}
            </button>
          ))}
        </div>
        <div className="fade-x no-scrollbar flex gap-2 overflow-x-auto pb-2 pr-10">
          <Chip active={!category} onClick={() => set({ category: undefined })}>
            All
          </Chip>
          {categories.map((c) => (
            <Chip
              key={c}
              active={category === c}
              onClick={() => set({ category: category === c ? undefined : c })}
            >
              {catLabel(c)}
            </Chip>
          ))}
        </div>
      </div>

      <p className="mt-6 text-sm text-muted-foreground">
        {list.length} {list.length === 1 ? "recipe" : "recipes"}
        {(q || category || meal) && (
          <button
            onClick={() => navigate({ search: {}, replace: true })}
            className="ml-3 inline-flex items-center gap-1 font-medium text-primary"
          >
            <X className="h-3.5 w-3.5" /> {t("recipes.clearFilters")}
          </button>
        )}
      </p>

      {list.length ? (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
          {list.map((r) => (
            <RecipeCard key={r.slug} recipe={r} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-3xl border border-dashed border-border p-10 text-center">
          <p className="font-display text-2xl">{t("recipes.none")}</p>
          <p className="mt-2 text-muted-foreground">
            Try another search, or let us suggest something from your ingredients.
          </p>
          <Link
            to="/pantry"
            className="mt-5 inline-flex rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground"
          >
            Cook from my kitchen
          </Link>
        </div>
      )}
    </main>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full border px-4 py-1.5 text-sm transition ${active ? "border-ink bg-ink text-ink-foreground" : "border-border bg-card hover:border-primary"}`}
    >
      {children}
    </button>
  );
}
