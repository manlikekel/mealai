import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Check, Clock, Flame, Lightbulb, Users } from "lucide-react";
import { useState } from "react";
import { RecipeCard } from "@/components/RecipeCard";
import { usePantry } from "@/lib/pantry";
import { getRecipe, recipes } from "@/lib/recipes";

export const Route = createFileRoute("/recipes/$slug")({
  loader: ({ params }) => {
    const recipe = getRecipe(params.slug);
    if (!recipe) throw notFound();
    return { recipe };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.recipe.title} — Ọbẹ` },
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

  const inKitchen = (k: string) =>
    pantry.items.some((p) => norm(k).includes(norm(p)) || norm(p).includes(norm(k)));
  const missing = recipe.keyIngredients.filter((k) => !inKitchen(k));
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
    <main>
      <section className="bg-ink text-ink-foreground">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-10 md:grid-cols-2 md:items-center md:py-14">
          <div>
            <Link
              to="/recipes"
              search={{ category: recipe.category }}
              className="inline-flex items-center gap-1.5 text-sm text-ink-foreground/70 hover:text-ink-foreground"
            >
              <ArrowLeft className="h-4 w-4" /> {recipe.category}
            </Link>
            <h1 className="mt-4 font-display text-4xl leading-tight md:text-5xl">{recipe.title}</h1>
            <p className="mt-4 text-lg text-ink-foreground/75">{recipe.description}</p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-foreground/85">
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-gold" /> Prep {recipe.prepMinutes} min
              </span>
              <span className="flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-gold" /> Cook {recipe.cookMinutes} min
              </span>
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
                  {m}
                </span>
              ))}
            </div>
          </div>
          <div className="overflow-hidden rounded-3xl bg-ink-foreground/5">
            {recipe.image ? (
              <img
                src={recipe.image}
                alt={recipe.title}
                className="aspect-[4/3] w-full object-cover object-top"
              />
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center font-display text-7xl text-gold">
                {recipe.title.charAt(0)}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-10 px-5 pt-12 lg:grid-cols-[360px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-soft">
            <h2 className="font-display text-2xl">Ingredients</h2>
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
                    onClick={() => setGot((s) => flip(s, i))}
                    className="flex w-full items-start gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-muted"
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${got.has(i) ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}
                    >
                      {got.has(i) && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span className={got.has(i) ? "text-muted-foreground line-through" : ""}>
                      {ing}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="space-y-10">
          {recipe.beforeYouCook.length > 0 && (
            <section>
              <h2 className="font-display text-2xl">Before you cook</h2>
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
              <h2 className="font-display text-2xl">Method</h2>
              <span className="text-sm text-muted-foreground">
                {done.size}/{recipe.directions.length} done
              </span>
            </div>
            <ol className="mt-4 space-y-3">
              {recipe.directions.map((d, i) => (
                <li key={i}>
                  <button
                    onClick={() => setDone((s) => flip(s, i))}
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
                <Lightbulb className="h-5 w-5 text-accent-foreground" /> Chef's tips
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

          <p className="text-sm text-muted-foreground">From the cookbook, page {recipe.page}.</p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pt-16">
          <h2 className="font-display text-3xl">
            More {recipe.category.replace(/^Nigerian /, "").toLowerCase()}
          </h2>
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
