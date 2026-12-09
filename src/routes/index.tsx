import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ChefHat, Coffee, Moon, Shuffle, Sun, Sunset } from "lucide-react";
import { InstallButton } from "@/components/InstallButton";
import { RecipeCard } from "@/components/RecipeCard";
import { applyDiets, useDiet } from "@/lib/diet";
import { greeting, useMealTime, usePantry } from "@/lib/pantry";
import { useDailySeed } from "@/lib/personal";
import { dayKey } from "@/lib/plan";
import {
  categories,
  dailyPick,
  mealLabel,
  recipes,
  suggestFromPantry,
  type Recipe,
  type MealTime,
} from "@/lib/recipes";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ọbẹ — Today's Nigerian menu" },
      {
        name: "description",
        content:
          "Breakfast, lunch and dinner ideas from authentic Nigerian recipes, plus meals from what's already in your kitchen.",
      },
    ],
  }),
  component: Today,
});

const mealIcon: Record<MealTime, typeof Sun> = {
  breakfast: Coffee,
  lunch: Sun,
  dinner: Sunset,
  snack: Moon,
};
const day: MealTime[] = ["breakfast", "lunch", "dinner"];

function Today() {
  const { meal, now } = useMealTime();
  const pantry = usePantry();
  const date = now ?? new Date(0);
  const { diet } = useDiet();
  const pool = applyDiets(recipes, diet);
  const daily = useDailySeed(now ? dayKey(now) : "");
  const live = !!now && daily.ready;
  const pickFor = (m: MealTime) =>
    dailyPick(m, date, pool, daily.seed) ?? dailyPick(m, date, recipes, daily.seed);
  const menu = day.map((m) => ({ meal: m, recipe: pickFor(m) }));
  const nowPick = pickFor(meal);
  const shuffle = () => daily.shuffle();
  const fromKitchen = pantry.items.length
    ? suggestFromPantry(pantry.items, meal, pool).slice(0, 3)
    : [];
  const Icon = mealIcon[meal];
  const quick = pool
    .filter(
      (r) =>
        r.prepMinutes + r.cookMinutes <= 45 &&
        r.image &&
        !r.category.startsWith("Kids") &&
        r.mealTimes.includes(meal),
    )
    .slice(0, 8);

  return (
    <main>
      <section className="bg-ink text-ink-foreground">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-12 pt-8 md:pb-16 md:grid-cols-[1.2fr_1fr] md:items-end md:pt-20">
          <div>
            <p className="flex items-center gap-2 text-sm font-medium uppercase tracking-[0.2em] text-gold">
              <Icon className="h-4 w-4" /> {now ? `${mealLabel[meal]} time` : "Today's menu"}
            </p>
            <h1 className="mt-4 font-display text-[2.6rem] leading-[1.05] sm:text-5xl md:text-6xl">
              {greeting(now)}.<br />
              <span className="text-gold">What are we cooking?</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-ink-foreground/75">
              {recipes.length} authentic Nigerian recipes, a fresh menu every day, and ideas built
              around what you already have at home.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/pantry"
                className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 font-semibold text-accent-foreground transition hover:opacity-90"
              >
                <ChefHat className="h-5 w-5" /> Cook from my kitchen
              </Link>
              <Link
                to="/recipes"
                className="inline-flex items-center gap-2 rounded-full border border-ink-foreground/25 px-6 py-3 font-medium transition hover:bg-ink-foreground/10"
              >
                Browse the cookbook <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
          {live && nowPick ? (
            <NowCard meal={meal} pick={nowPick} onShuffle={shuffle} />
          ) : (
            <div className="aspect-[4/3] animate-pulse rounded-3xl bg-ink-foreground/5" />
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
              Today's menu
            </p>
            <h2 className="mt-1 font-display text-3xl md:text-4xl">Breakfast, lunch & dinner</h2>
          </div>
          <button
            onClick={shuffle}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium transition hover:border-primary hover:text-primary active:scale-95"
          >
            <Shuffle className="h-4 w-4" /> Shuffle
          </button>
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {menu.map(({ meal: m, recipe }) =>
            !live ? (
              <div key={m} className="aspect-[4/5] animate-pulse rounded-2xl bg-muted" />
            ) : recipe ? (
              <div
                key={m}
                className={
                  m === meal && now
                    ? "rounded-[1.4rem] ring-2 ring-gold ring-offset-4 ring-offset-background"
                    : ""
                }
              >
                <RecipeCard
                  recipe={recipe}
                  eyebrow={m === meal && now ? `${mealLabel[m]} · now` : mealLabel[m]}
                />
              </div>
            ) : null,
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-16">
        <div className="rounded-3xl border border-border bg-card p-8 shadow-soft md:p-10">
          {fromKitchen.length > 0 ? (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                    From your kitchen
                  </p>
                  <h2 className="mt-1 font-display text-3xl">
                    You can make these for {mealLabel[meal].toLowerCase()}
                  </h2>
                </div>
                <Link
                  to="/pantry"
                  className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Update my ingredients →
                </Link>
              </div>
              <div className="mt-8 grid gap-6 md:grid-cols-3">
                {fromKitchen.map((s) => (
                  <RecipeCard
                    key={s.recipe.slug}
                    recipe={s.recipe}
                    footer={
                      <p className="text-sm text-muted-foreground">
                        {s.missing.length === 0
                          ? "You have everything"
                          : `Missing: ${s.missing.join(", ")}`}
                      </p>
                    }
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-start gap-5 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="font-display text-3xl">What's in your kitchen?</h2>
                <p className="mt-2 max-w-xl text-muted-foreground">
                  Tell us the ingredients you have and we'll suggest what to cook right now — no
                  extra trip to the market.
                </p>
              </div>
              <Link
                to="/pantry"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground transition hover:opacity-90"
              >
                <ChefHat className="h-5 w-5" /> Add my ingredients
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="pt-16">
        <div className="mx-auto flex max-w-6xl items-end justify-between gap-4 px-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
              Short on time
            </p>
            <h2 className="mt-1 font-display text-3xl">Ready in 45 minutes or less</h2>
          </div>
          <Link to="/recipes" className="shrink-0 text-sm font-semibold text-primary">
            See all →
          </Link>
        </div>
        <div className="no-scrollbar mt-2 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-[max(1.25rem,calc((100vw-72rem)/2+1.25rem))] px-[max(1.25rem,calc((100vw-72rem)/2+1.25rem))] pb-10 pt-4">
          {quick.map((r) => (
            <div key={r.slug} className="w-[72%] shrink-0 snap-start sm:w-[40%] lg:w-[23%]">
              <RecipeCard recipe={r} />
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5">
        <InstallButton variant="card" />
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-16">
        <h2 className="font-display text-3xl">Explore the cookbook</h2>
        <div className="mt-6 flex flex-wrap gap-2">
          {categories.map((c) => (
            <Link
              key={c}
              to="/recipes"
              search={{ category: c }}
              className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium transition hover:border-primary hover:text-primary"
            >
              {c.replace(/^Nigerian /, "")}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}

function NowCard({
  meal,
  pick,
  onShuffle,
}: {
  meal: MealTime;
  pick: Recipe;
  onShuffle: () => void;
}) {
  return (
    <div className="relative">
      <Link
        to="/recipes/$slug"
        params={{ slug: pick.slug }}
        className="group relative block overflow-hidden rounded-3xl bg-ink-foreground/5 ring-1 ring-ink-foreground/10"
      >
        <div className="aspect-[4/3] overflow-hidden">
          {pick.image ? (
            <img
              src={pick.image}
              alt={pick.title}
              className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center font-display text-6xl text-gold">
              {pick.title.charAt(0)}
            </div>
          )}
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/80 to-transparent p-6 pt-16">
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">
            Chef's pick · {mealLabel[meal]}
          </p>
          <p className="mt-1 font-display text-2xl">{pick.title}</p>
          <p className="mt-1 text-sm text-ink-foreground/70">
            {pick.prepMinutes + pick.cookMinutes} min · {pick.difficulty}
          </p>
        </div>
      </Link>
      <button
        onClick={onShuffle}
        aria-label="Shuffle today's picks"
        className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-ink/60 px-3 py-2 text-sm font-medium text-ink-foreground backdrop-blur-md transition hover:bg-ink/80 active:scale-95"
      >
        <Shuffle className="h-4 w-4" /> Shuffle
      </button>
    </div>
  );
}
