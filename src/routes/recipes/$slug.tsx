import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  ChefHat,
  Clock,
  Flame,
  Heart,
  Lightbulb,
  Minus,
  Plus,
  Share2,
  ShoppingBasket,
  Users,
} from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { AddToPlan } from "@/components/AddToPlan";
import { Confetti } from "@/components/Confetti";
import { CookMode } from "@/components/CookMode";
import { baseServings, scaleLine } from "@/lib/diet";
import { RecipeCard } from "@/components/RecipeCard";
import { useFavorites, useShoppingList } from "@/lib/store";
import { usePantry } from "@/lib/pantry";
import { YourTake } from "@/components/YourTake";
import { guideFor } from "@/data/ingredients";
import { useLang } from "@/lib/i18n";
import { useCooked, useNotes } from "@/lib/history";
import { catLabel, fmtDuration, haptic } from "@/lib/format";
import { DishImage } from "@/components/RecipeCard";
import { getRecipe, recipes, type MealTime } from "@/lib/recipes";

export const Route = createFileRoute("/recipes/$slug")({
  loader: ({ params }) => {
    const recipe = getRecipe(params.slug);
    if (!recipe) throw notFound();
    return { recipe };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.recipe.title} — ChopWell` },
          { name: "description", content: loaderData.recipe.description.slice(0, 160) },
          { property: "og:title", content: loaderData.recipe.title },
          { property: "og:description", content: loaderData.recipe.description.slice(0, 160) },
        ]
      : [],
  }),
  component: RecipePage,
});

const norm = (s: string) => s.toLowerCase().trim().replace(/s$/, "");

function RecipePage() {
  const { recipe } = Route.useLoaderData();
  const pantry = usePantry();
  const [done, setDone] = useState<Set<number>>(new Set());
  const [got, setGot] = useState<Set<number>>(new Set());
  const [cooking, setCooking] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const base = baseServings(recipe.servings);
  const [serves, setServes] = useState(base);
  const factor = serves / base;
  const unit =
    recipe.servings
      .replace(/^[\d\s–-]+/, "")
      .replace(/\(.*\)/, "")
      .trim() || "people";
  const closeCook = useCallback(() => setCooking(false), []);
  const cookedLog = useCooked();
  const finishCook = useCallback(() => {
    setCooking(false);
    setCelebrate(true);
    haptic(40);
    window.setTimeout(() => setCelebrate(false), 3200);
    cookedLog.markCooked(recipe.slug);
    toast.success("Enjoy! Logged as cooked today", {
      description: "Rate it under “Your take” so your picks learn what you like.",
    });
  }, [cookedLog, recipe.slug]);
  const fav = useFavorites();
  const { t } = useLang();
  const myNote = useNotes().note(recipe.slug);
  const explained = guideFor(recipe.ingredients);
  const shopping = useShoppingList();
  const saved = fav.isFavorite(recipe.slug);

  const inKitchen = (k: string) =>
    pantry.items.some((p) => norm(k).includes(norm(p)) || norm(p).includes(norm(k)));
  const missing = recipe.keyIngredients.filter((k) => !inKitchen(k));
  const toBuy = () => {
    const hasPantry = pantry.items.length > 0;
    const lines = hasPantry
      ? recipe.ingredients.filter((line) =>
          missing.some((k) => line.toLowerCase().includes(norm(k))),
        )
      : recipe.ingredients;
    const list = (lines.length ? lines : recipe.ingredients).map((l) => scaleLine(l, factor));
    shopping.addMany(recipe.slug, list);
    toast.success(
      `${list.length} item${list.length === 1 ? "" : "s"} added to your shopping list`,
      {
        description: hasPantry
          ? "Only what's missing from your kitchen."
          : "Add your ingredients in My kitchen to only add what's missing.",
      },
    );
  };
  const share = async () => {
    const data = {
      title: recipe.title,
      text: `${recipe.title} — on ChopWell`,
      url: window.location.href,
    };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(data.url);
        toast.success("Link copied");
      }
    } catch {
      /* share cancelled */
    }
  };
  const related = recipes
    .filter((r) => r.category === recipe.category && r.slug !== recipe.slug)
    .slice(0, 3);
  const flip = (set: Set<number>, i: number) => {
    const n = new Set(set);
    if (n.has(i)) n.delete(i);
    else n.add(i);
    return n;
  };

  return (
    <main className="pb-20 md:pb-0">
      <div className="fixed inset-x-0 bottom-[calc(4.4rem+env(safe-area-inset-bottom))] z-30 px-3 md:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2 rounded-full border border-border bg-card/95 p-1.5 shadow-soft backdrop-blur-xl">
          <button
            onClick={() => {
              haptic();
              setCooking(true);
            }}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-gold font-semibold text-accent-foreground active:scale-[0.98]"
          >
            <ChefHat className="h-5 w-5" /> {t("startCooking")}
          </button>
          <button
            aria-label={saved ? t("saved") : t("save")}
            aria-pressed={saved}
            onClick={() => {
              haptic();
              fav.toggle(recipe.slug);
              toast(saved ? "Removed from saved" : "Saved to your recipes");
            }}
            className={`flex h-11 w-11 items-center justify-center rounded-full ${saved ? "bg-gold/15 text-accent-foreground dark:text-gold" : "bg-secondary"}`}
          >
            <Heart className={`h-5 w-5 ${saved ? "fill-current" : ""}`} />
          </button>
          <button
            aria-label={t("plan")}
            onClick={() => setPlanning(true)}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary"
          >
            <CalendarPlus className="h-5 w-5" />
          </button>
          <button
            aria-label={t("shoppingList")}
            onClick={toBuy}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary"
          >
            <ShoppingBasket className="h-5 w-5" />
          </button>
          <button
            aria-label="Share recipe"
            onClick={share}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary"
          >
            <Share2 className="h-5 w-5" />
          </button>
        </div>
      </div>
      {celebrate && <Confetti />}
      {cooking && <CookMode recipe={recipe} onClose={closeCook} onFinish={finishCook} />}
      {planning && <AddToPlan recipe={recipe} onClose={() => setPlanning(false)} />}
      <section className="bg-ink text-ink-foreground">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 pb-10 pt-0 sm:pt-8 md:grid-cols-2 md:items-center md:gap-10 md:py-14">
          <div>
            <Link
              to="/recipes"
              search={{ category: recipe.category }}
              className="inline-flex items-center gap-1.5 text-sm text-ink-foreground/70 hover:text-ink-foreground"
            >
              <ArrowLeft className="h-4 w-4" /> {catLabel(recipe.category)}
            </Link>
            <h1 className="mt-4 font-display text-4xl leading-tight md:text-5xl">{recipe.title}</h1>
            <p className="mt-3 text-base text-ink-foreground/75 md:mt-4 md:text-lg">
              {recipe.description}
            </p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-foreground/85">
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-gold" /> {t("recipe.prep")}{" "}
                {fmtDuration(recipe.prepMinutes)}
              </span>
              {recipe.cookMinutes > 0 ? (
                <span className="flex items-center gap-1.5">
                  <Flame className="h-4 w-4 text-gold" /> {t("recipe.cook")}{" "}
                  {fmtDuration(recipe.cookMinutes)}
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <Flame className="h-4 w-4 text-gold" /> No cooking
                </span>
              )}
              {recipe.servings && (
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-gold" /> {recipe.servings}
                </span>
              )}
              <span className="rounded-full bg-ink-foreground/10 px-3 py-0.5">
                {recipe.difficulty}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {recipe.mealTimes.map((m) => (
                <span
                  key={m}
                  className="rounded-full border border-gold/40 px-3 py-0.5 text-xs uppercase tracking-wider text-gold"
                >
                  {t(`meal.${m as MealTime}`)}
                </span>
              ))}
            </div>
            <div className="mt-8 hidden flex-wrap gap-2 md:flex">
              <button
                onClick={() => setCooking(true)}
                className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 font-semibold text-accent-foreground transition hover:opacity-90"
              >
                <ChefHat className="h-5 w-5" /> {t("startCooking")}
              </button>
              <button
                onClick={() => {
                  fav.toggle(recipe.slug);
                  toast(saved ? "Removed from saved" : "Saved to your recipes");
                }}
                aria-pressed={saved}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-3 text-sm font-medium transition ${saved ? "border-gold bg-gold/15 text-gold" : "border-ink-foreground/25 hover:bg-ink-foreground/10"}`}
              >
                <Heart className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />{" "}
                {saved ? t("saved") : t("save")}
              </button>
              <button
                onClick={toBuy}
                className="inline-flex items-center gap-2 rounded-full border border-ink-foreground/25 px-4 py-3 text-sm font-medium transition hover:bg-ink-foreground/10"
              >
                <ShoppingBasket className="h-4 w-4" /> {t("shoppingList")}
              </button>
              <button
                onClick={() => setPlanning(true)}
                className="inline-flex items-center gap-2 rounded-full border border-ink-foreground/25 px-4 py-3 text-sm font-medium transition hover:bg-ink-foreground/10"
              >
                <CalendarPlus className="h-4 w-4" /> {t("plan")}
              </button>
              <button
                onClick={share}
                aria-label="Share recipe"
                className="inline-flex items-center gap-2 rounded-full border border-ink-foreground/25 px-4 py-3 text-sm font-medium transition hover:bg-ink-foreground/10"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="order-first -mx-5 overflow-hidden bg-ink-foreground/5 sm:mx-0 sm:rounded-3xl md:order-none">
            <div className="aspect-[4/3] w-full">
              <DishImage recipe={recipe} eager sizes="(min-width: 768px) 50vw, 100vw" />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-10 px-5 pt-12 lg:grid-cols-[360px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-soft">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl">{t("recipe.ingredients")}</h2>
              <div className="flex items-center gap-1 rounded-full bg-secondary p-1">
                <button
                  aria-label="Fewer servings"
                  onClick={() => setServes((n) => Math.max(1, n - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-card shadow-sm disabled:opacity-40"
                  disabled={serves <= 1}
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-16 text-center text-sm font-medium tabular-nums">
                  {serves} {serves === 1 && unit === "people" ? "person" : unit}
                </span>
                <button
                  aria-label="More servings"
                  onClick={() => setServes((n) => Math.min(50, n + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-card shadow-sm"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
            {serves !== base && (
              <p className="mt-2 text-xs text-muted-foreground">
                Scaled from {base}. Spices and salt — adjust to taste.{" "}
                <button onClick={() => setServes(base)} className="underline">
                  Reset
                </button>
              </p>
            )}
            {pantry.ready && pantry.items.length > 0 && (
              <p
                className={`mt-2 rounded-xl px-3 py-2 text-sm ${missing.length ? "bg-secondary" : "bg-primary/10 text-primary"}`}
              >
                {missing.length
                  ? `From your kitchen you're missing: ${missing.join(", ")}`
                  : "You have all the key ingredients 🎉"}
              </p>
            )}
            <ul className="mt-4 space-y-1">
              {recipe.ingredients.map((ing, i) => (
                <li key={i}>
                  <button
                    onClick={() => {
                      haptic();
                      setGot((s) => flip(s, i));
                    }}
                    className="flex w-full items-start gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-muted"
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${got.has(i) ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}
                    >
                      {got.has(i) && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span className={got.has(i) ? "text-muted-foreground line-through" : ""}>
                      {scaleLine(ing, factor)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {explained.length > 0 && (
              <div className="mt-5 border-t border-border pt-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  {t("recipe.guide")}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {explained.map((g) => (
                    <Link
                      key={g.id}
                      to="/guide"
                      hash={g.id}
                      className="rounded-full bg-secondary px-3 py-1 text-xs font-medium hover:bg-muted"
                    >
                      {g.name} ↗
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          {myNote && (
            <div className="mt-4 rounded-2xl border border-gold/40 bg-gold/10 p-4 text-sm">
              <p className="font-semibold">{t("recipe.notes")}</p>
              <p className="mt-1 whitespace-pre-line">{myNote}</p>
            </div>
          )}
        </aside>

        <div className="space-y-10">
          {recipe.beforeYouCook.length > 0 && (
            <section>
              <h2 className="font-display text-2xl">{t("recipe.before")}</h2>
              <ul className="mt-4 space-y-3">
                {recipe.beforeYouCook.map((b, i) => (
                  <li key={i} className="flex gap-3 text-foreground/85">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" /> {b}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-2xl">{t("recipe.method")}</h2>
              <span className="text-sm text-muted-foreground">
                {done.size}/{recipe.directions.length} {t("recipe.done")}
              </span>
            </div>
            <ol className="mt-4 space-y-3">
              {recipe.directions.map((d, i) => (
                <li key={i}>
                  <button
                    onClick={() => {
                      haptic();
                      setDone((s) => flip(s, i));
                    }}
                    className={`flex w-full gap-4 rounded-2xl border p-4 text-left transition ${done.has(i) ? "border-primary/30 bg-primary/5" : "border-border bg-card hover:border-primary/40"}`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display ${done.has(i) ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
                    >
                      {done.has(i) ? <Check className="h-4 w-4" /> : i + 1}
                    </span>
                    <span
                      className={`leading-relaxed ${done.has(i) ? "text-muted-foreground" : ""}`}
                    >
                      {d}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </section>

          {recipe.tips.length > 0 && (
            <section className="rounded-3xl bg-secondary p-6">
              <h2 className="flex items-center gap-2 font-display text-2xl">
                <Lightbulb className="h-5 w-5 text-accent-foreground dark:text-gold" />{" "}
                {t("recipe.tips")}
              </h2>
              <ul className="mt-4 space-y-2">
                {recipe.tips.map((t, i) => (
                  <li key={i} className="text-foreground/85">
                    {t}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <button
            onClick={() => setCooking(true)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-4 font-semibold text-primary-foreground sm:w-auto"
          >
            <ChefHat className="h-5 w-5" /> {t("cookStepByStep")}
          </button>
          <YourTake slug={recipe.slug} />
          <p className="text-sm text-muted-foreground">From the cookbook, page {recipe.page}.</p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pt-16">
          <h2 className="font-display text-3xl">More {catLabel(recipe.category).toLowerCase()}</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {related.map((r) => (
              <RecipeCard key={r.slug} recipe={r} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
