import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Plus, Sparkles, Trash2, X } from "lucide-react";
import { useState } from "react";
import { DietChips } from "@/components/DietChips";
import { FridgeScanner } from "@/components/FridgeScanner";
import { RecipeCard } from "@/components/RecipeCard";
import { applyDiets, useDiet } from "@/lib/diet";
import { askChef } from "@/lib/chef.functions";
import { commonIngredients, useMealTime, usePantry } from "@/lib/pantry";
import { getRecipe, mealLabel, recipes, suggestFromPantry, type MealTime } from "@/lib/recipes";

export const Route = createFileRoute("/pantry")({
  head: () => ({
    meta: [
      { title: "My kitchen — Ọbẹ" },
      {
        name: "description",
        content:
          "Tell us what ingredients you have at home and get Nigerian meal ideas for right now.",
      },
    ],
  }),
  component: PantryPage,
});

const meals: MealTime[] = ["breakfast", "lunch", "dinner", "snack"];

function PantryPage() {
  const pantry = usePantry();
  const { meal: clockMeal, now } = useMealTime();
  const [picked, setPicked] = useState<MealTime | null>(null);
  const meal = picked ?? clockMeal;
  const [text, setText] = useState("");
  const [note, setNote] = useState("");

  const { diet } = useDiet();
  const suggestions = suggestFromPantry(pantry.items, meal, applyDiets(recipes, diet));
  // "Ready" = nothing missing, or one thing missing when most of the dish is covered.
  const isReady = (x: (typeof suggestions)[number]) =>
    x.missing.length === 0 || (x.missing.length === 1 && x.have.length >= 2);
  const ready = suggestions.filter(isReady).slice(0, 6);
  const almost = suggestions.filter((x) => !isReady(x)).slice(0, 6);

  const chefFn = useServerFn(askChef);
  const chef = useMutation({
    mutationFn: () =>
      chefFn({ data: { pantry: pantry.items, meal, note: note || undefined, diet } }),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    pantry.add(text);
    setText("");
  };

  return (
    <main className="mx-auto max-w-6xl px-5 pt-12">
      <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
        My kitchen
      </p>
      <h1 className="mt-1 font-display text-4xl md:text-5xl">What do you have at home?</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Add your ingredients and we'll match them to recipes
        {now ? `, with ${mealLabel[meal].toLowerCase()} in mind` : ""}. Your list is saved on this
        device.
      </p>

      <div className="mt-8">
        <FridgeScanner have={pantry.items} onAdd={(items) => pantry.add(items.join(","))} />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.4fr]">
        <section className="min-w-0 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
          <form onSubmit={submit} className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. rice, tomatoes, chicken"
              className="min-w-0 flex-1 rounded-full border border-input bg-background px-4 py-2.5 outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </form>

          <div className="mt-5 flex min-h-12 flex-wrap gap-2">
            {pantry.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing added yet — type above or tap the common ones below.
              </p>
            ) : (
              pantry.items.map((i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1 text-sm text-ink-foreground"
                >
                  {i}
                  <button
                    aria-label={`Remove ${i}`}
                    onClick={() => pantry.remove(i)}
                    className="rounded-full p-0.5 hover:bg-ink-foreground/20"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))
            )}
          </div>
          {pantry.items.length > 0 && (
            <button
              onClick={pantry.clear}
              className="mt-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear all
            </button>
          )}

          <h2 className="mt-8 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
            Quick add
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {commonIngredients.map((c) => {
              const on = pantry.items.includes(c);
              return (
                <button
                  key={c}
                  onClick={() => pantry.toggle(c)}
                  className={`rounded-full border px-3 py-1 text-sm transition ${on ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary"}`}
                >
                  {on ? "✓ " : "+ "}
                  {c}
                </button>
              );
            })}
          </div>
        </section>

        <section className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm text-muted-foreground">Cooking for</span>
            {meals.map((m) => (
              <button
                key={m}
                onClick={() => setPicked(m)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${meal === m ? "bg-ink text-ink-foreground" : "bg-secondary hover:bg-muted"}`}
              >
                {mealLabel[m]}
                {m === clockMeal && now ? " · now" : ""}
              </button>
            ))}
          </div>

          <div className="mt-4">
            <DietChips compact />
          </div>

          <div className="mt-6 rounded-3xl bg-ink p-6 text-ink-foreground">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-gold" />
              <h2 className="font-display text-2xl">Ask the chef</h2>
            </div>
            <p className="mt-2 text-sm text-ink-foreground/70">
              AI picks the best three dishes for {mealLabel[meal].toLowerCase()} from your
              ingredients, with swaps for anything missing.
            </p>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Anything else? e.g. ‘quick, under 30 min’ or ‘no pepper for the kids’"
              className="mt-4 w-full rounded-full bg-ink-foreground/10 px-4 py-2.5 text-sm text-ink-foreground placeholder:text-ink-foreground/50 outline-none focus:ring-2 focus:ring-gold"
            />
            <button
              disabled={pantry.items.length === 0 || chef.isPending}
              onClick={() => chef.mutate()}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 font-semibold text-accent-foreground transition hover:opacity-90 disabled:opacity-50"
            >
              {chef.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {chef.isPending ? "Thinking…" : "Suggest a meal"}
            </button>
            {pantry.items.length === 0 && (
              <p className="mt-2 text-xs text-ink-foreground/60">Add a few ingredients first.</p>
            )}
            {chef.isError && (
              <p className="mt-4 rounded-xl bg-ink-foreground/10 p-3 text-sm">
                The chef is unavailable right now — the matches below are still based on your
                ingredients.
              </p>
            )}
            {chef.data && (
              <div className="mt-5 space-y-3">
                <p className="text-ink-foreground/85">{chef.data.intro}</p>
                {chef.data.picks.map((p) => {
                  const r = getRecipe(p.slug);
                  return (
                    <Link
                      key={p.slug}
                      to="/recipes/$slug"
                      params={{ slug: p.slug }}
                      className="flex gap-4 rounded-2xl bg-ink-foreground/5 p-3 transition hover:bg-ink-foreground/10"
                    >
                      {r?.image && (
                        <img
                          src={r.image}
                          alt=""
                          className="h-20 w-20 shrink-0 rounded-xl object-cover object-top"
                        />
                      )}
                      <div>
                        <p className="font-display text-lg">{p.title}</p>
                        <p className="text-sm text-ink-foreground/75">{p.reason}</p>
                        {p.swaps.length > 0 && (
                          <p className="mt-1 text-xs text-gold">Swaps: {p.swaps.join(" · ")}</p>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {pantry.ready && pantry.items.length > 0 && (
        <>
          <Results
            title={`Ready to cook for ${mealLabel[meal].toLowerCase()}`}
            hint="You have everything, or you're one ingredient away."
            list={ready}
          />
          <Results
            title="Almost there"
            hint="A quick trip to the market and you're set."
            list={almost}
          />
          {suggestions.length === 0 && (
            <p className="mt-12 text-center text-muted-foreground">
              No matches yet — try adding staples like onions, pepper or rice.
            </p>
          )}
        </>
      )}
    </main>
  );
}

function Results({
  title,
  hint,
  list,
}: {
  title: string;
  hint: string;
  list: ReturnType<typeof suggestFromPantry>;
}) {
  if (list.length === 0) return null;
  return (
    <section className="pt-14">
      <h2 className="font-display text-3xl">{title}</h2>
      <p className="mt-1 text-muted-foreground">{hint}</p>
      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((s) => (
          <RecipeCard
            key={s.recipe.slug}
            recipe={s.recipe}
            footer={
              <div className="mt-auto pt-2 text-sm">
                <p className="text-primary">✓ {s.have.join(", ")}</p>
                {s.missing.length > 0 && (
                  <p className="text-muted-foreground">Need: {s.missing.join(", ")}</p>
                )}
              </div>
            }
          />
        ))}
      </div>
    </section>
  );
}
