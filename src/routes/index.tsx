import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  ChefHat,
  Coffee,
  Moon,
  PartyPopper,
  Search,
  Shuffle,
  Sun,
  Sunset,
} from "lucide-react";
import { InstallButton } from "@/components/InstallButton";
import { DishImage, RecipeCard } from "@/components/RecipeCard";
import { TonightPrep } from "@/components/TonightPrep";
import { personalPick, useCooked, useRatings } from "@/lib/history";
import { useLang } from "@/lib/i18n";
import { useFavorites } from "@/lib/store";
import { applyDiets, useDiet } from "@/lib/diet";
import { useMealTime, usePantry } from "@/lib/pantry";
import { useDailySeed } from "@/lib/personal";
import { dayKey } from "@/lib/plan";
import { catLabel, fmtDuration, totalMinutes } from "@/lib/format";
import {
  categories,
  dailyPick,
  recipes,
  suggestFromPantry,
  type Recipe,
  type MealTime,
} from "@/lib/recipes";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ChopWell — Today's Nigerian menu" },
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
  const { t } = useLang();
  const navigate = useNavigate();
  const cooked = useCooked();
  const { all: ratings } = useRatings();
  const { favorites } = useFavorites();
  const taste = { recent: cooked.recent(10), ratings, favorites };
  const pickFor = (m: MealTime) =>
    personalPick(m, date, pool, daily.seed, taste) ?? dailyPick(m, date, recipes, daily.seed);
  const mealName = (m: MealTime) => t(`meal.${m}`);
  const hour = now?.getHours() ?? -1;
  const greet =
    hour < 0
      ? t("greet.welcome")
      : hour < 12
        ? t("greet.morning")
        : hour < 17
          ? t("greet.afternoon")
          : t("greet.evening");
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
              <Icon className="h-4 w-4" />{" "}
              {now ? t("home.mealTime", { meal: mealName(meal) }) : t("home.todaysMenu")}
            </p>
            <h1 className="mt-3 font-display text-[2.1rem] leading-[1.08] sm:mt-4 sm:text-5xl md:text-6xl">
              {greet}.<br />
              <span className="text-gold">{t("home.question")}</span>
            </h1>
            <p className="mt-5 hidden max-w-lg text-lg text-ink-foreground/75 sm:block">
              {t("home.tagline", { n: recipes.length })}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const q = new FormData(e.currentTarget).get("q")?.toString().trim();
                void navigate({ to: "/recipes", search: q ? { q } : {} });
              }}
              className="relative mt-5 max-w-lg sm:mt-7"
              role="search"
            >
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-foreground/50" />
              <input
                name="q"
                type="search"
                enterKeyHint="search"
                placeholder={t("recipes.search")}
                className="h-12 w-full rounded-full border border-ink-foreground/15 bg-ink-foreground/10 pl-12 pr-4 text-base text-ink-foreground placeholder:text-ink-foreground/50 outline-none focus:border-gold focus:bg-ink-foreground/15"
              />
            </form>
            <div className="mt-4 flex flex-wrap gap-2 sm:mt-6 sm:gap-3">
              <Link
                to="/pantry"
                className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-accent-foreground transition hover:opacity-90 sm:px-6 sm:py-3 sm:text-base"
              >
                <ChefHat className="h-5 w-5" /> {t("home.cookFromKitchen")}
              </Link>
              <Link
                to="/recipes"
                className="inline-flex items-center gap-2 rounded-full border border-ink-foreground/25 px-5 py-2.5 text-sm font-medium transition hover:bg-ink-foreground/10 sm:px-6 sm:py-3 sm:text-base"
              >
                {t("home.browse")} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
          {live && nowPick ? (
            <NowCard
              label={`${t("home.chefsPick")} · ${mealName(meal)}`}
              shuffleLabel={t("shuffle")}
              pick={nowPick}
              onShuffle={shuffle}
            />
          ) : (
            <div className="aspect-[4/3] animate-pulse rounded-3xl bg-ink-foreground/5" />
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
              {t("home.todaysMenu")}
            </p>
            <h2 className="mt-1 font-display text-3xl md:text-4xl">{t("home.bld")}</h2>
          </div>
          <button
            onClick={shuffle}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium transition hover:border-primary hover:text-primary active:scale-95"
          >
            <Shuffle className="h-4 w-4" /> {t("shuffle")}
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
                  eyebrow={m === meal && now ? `${mealName(m)} · ${t("home.now")}` : mealName(m)}
                />
              </div>
            ) : null,
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-10 empty:hidden">
        <TonightPrep />
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-16">
        <div className="rounded-3xl border border-border bg-card p-8 shadow-soft md:p-10">
          {fromKitchen.length > 0 ? (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                    {t("home.fromKitchen")}
                  </p>
                  <h2 className="mt-1 font-display text-3xl">
                    {t("home.youCanMake", { meal: mealName(meal).toLowerCase() })}
                  </h2>
                </div>
                <Link
                  to="/pantry"
                  className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
                >
                  {t("home.updateIngredients")}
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
                <h2 className="font-display text-3xl">{t("home.whatsInKitchen")}</h2>
                <p className="mt-2 max-w-xl text-muted-foreground">
                  {t("home.whatsInKitchenBody")}
                </p>
              </div>
              <Link
                to="/pantry"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground transition hover:opacity-90"
              >
                <ChefHat className="h-5 w-5" /> {t("home.addIngredients")}
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="pt-16">
        <div className="mx-auto flex max-w-6xl items-end justify-between gap-4 px-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
              {t("home.shortOnTime")}
            </p>
            <h2 className="mt-1 font-display text-3xl">{t("home.ready45")}</h2>
          </div>
          <Link to="/recipes" className="shrink-0 text-sm font-semibold text-primary">
            {t("home.seeAll")}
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
        <Link
          to="/party"
          className="group flex flex-col items-start gap-4 rounded-3xl border border-border bg-card p-6 shadow-soft transition hover:border-primary sm:flex-row sm:items-center sm:justify-between md:p-8"
        >
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold/20">
              <PartyPopper className="h-7 w-7 text-accent-foreground dark:text-gold" />
            </span>
            <div>
              <p className="font-display text-2xl">{t("home.party")}</p>
              <p className="text-sm text-muted-foreground">{t("home.partyBody")}</p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">
            {t("home.partyCta")}{" "}
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </span>
        </Link>
        <InstallButton variant="card" />
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-16">
        <h2 className="font-display text-3xl">{t("home.explore")}</h2>
        <div className="mt-6 flex flex-wrap gap-2">
          {categories.map((c) => (
            <Link
              key={c}
              to="/recipes"
              search={{ category: c }}
              className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium transition hover:border-primary hover:text-primary"
            >
              {catLabel(c)}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}

function NowCard({
  label,
  shuffleLabel,
  pick,
  onShuffle,
}: {
  label: string;
  shuffleLabel: string;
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
          <DishImage
            recipe={pick}
            eager
            sizes="(min-width: 768px) 45vw, 100vw"
            className="transition-transform duration-700 group-hover:scale-105"
          />
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/80 to-transparent p-6 pt-16">
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">{label}</p>
          <p className="mt-1 font-display text-2xl">{pick.title}</p>
          <p className="mt-1 text-sm text-ink-foreground/70">
            {fmtDuration(totalMinutes(pick))} · {pick.difficulty}
          </p>
        </div>
      </Link>
      <button
        onClick={onShuffle}
        aria-label="Shuffle today's picks"
        className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-ink/60 px-3 py-2 text-sm font-medium text-ink-foreground backdrop-blur-md transition hover:bg-ink/80 active:scale-95"
      >
        <Shuffle className="h-4 w-4" /> {shuffleLabel}
      </button>
    </div>
  );
}
