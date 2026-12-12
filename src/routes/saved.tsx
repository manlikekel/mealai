import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, CookingPot, Copy, Heart, ShoppingBasket, Star, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DataBackup } from "@/components/DataBackup";
import { RecipeCard } from "@/components/RecipeCard";
import { getRecipe, type Recipe } from "@/lib/recipes";
import { daysSince, useCooked, useNotes, useRatings } from "@/lib/history";
import { useLang } from "@/lib/i18n";
import { useFavorites, useShoppingList } from "@/lib/store";

export const Route = createFileRoute("/saved")({
  validateSearch: (s: Record<string, unknown>): { tab?: "shopping" | "history" | undefined } => ({
    tab: s["tab"] === "shopping" || s["tab"] === "history" ? s["tab"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Saved — ChopWell" },
      { name: "description", content: "Your saved Nigerian recipes and shopping list." },
    ],
  }),
  component: SavedPage,
});

function SavedPage() {
  const fav = useFavorites();
  const shop = useShoppingList();
  const search = Route.useSearch();
  const [tab, setTab] = useState<"recipes" | "shopping" | "history">(search.tab ?? "recipes");
  const { t } = useLang();
  const cooked = useCooked();
  const saved = fav.favorites.map(getRecipe).filter((r): r is Recipe => !!r);
  const open = shop.lines.filter((l) => !shop.done(l.key)).length;

  const groups = new Map<string, typeof shop.lines>();
  for (const l of shop.lines) groups.set(l.slug, [...(groups.get(l.slug) ?? []), l]);

  const copy = async () => {
    const text = shop.lines
      .filter((l) => !shop.done(l.key))
      .map((l) => `• ${l.text}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(`Shopping list (ChopWell)\n${text}`);
      toast.success("Copied — paste it into WhatsApp or Notes");
    } catch {
      toast.error("Couldn't copy on this device");
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-5 pt-10 md:pt-12">
      <h1 className="font-display text-4xl md:text-5xl">{t("saved.title")}</h1>

      <div className="no-scrollbar mt-6 inline-flex max-w-full overflow-x-auto rounded-full bg-secondary p-1">
        {(
          [
            ["recipes", `${t("saved.recipes")} · ${saved.length}`, Heart],
            ["shopping", `${t("saved.shopping")} · ${open}`, ShoppingBasket],
            ["history", `${t("saved.history")} · ${cooked.log.length}`, CookingPot],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${tab === key ? "bg-card shadow-sm" : "text-muted-foreground"}`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === "history" ? (
        <History />
      ) : tab === "recipes" ? (
        saved.length ? (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
            {saved.map((r) => (
              <RecipeCard key={r.slug} recipe={r} />
            ))}
          </div>
        ) : (
          <Empty
            title="No saved recipes yet"
            body="Tap the heart on any recipe to keep it here — handy for your weekly favourites."
            cta={{ to: "/recipes", label: "Browse recipes" }}
          />
        )
      ) : shop.lines.length ? (
        <div className="mt-8 max-w-2xl">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={copy}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              <Copy className="h-4 w-4" /> {t("saved.copy")}
            </button>
            <button
              onClick={shop.clearDone}
              className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium"
            >
              <Check className="h-4 w-4" /> Clear ticked
            </button>
            <button
              onClick={shop.clearAll}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" /> Clear all
            </button>
          </div>
          <div className="mt-6 space-y-6">
            {[...groups.entries()].map(([slug, lines]) => {
              const r = getRecipe(slug);
              return (
                <section
                  key={slug}
                  className="rounded-3xl border border-border bg-card p-5 shadow-soft"
                >
                  {r ? (
                    <Link
                      to="/recipes/$slug"
                      params={{ slug }}
                      className="font-display text-xl hover:underline"
                    >
                      {r.title}
                    </Link>
                  ) : (
                    <p className="font-display text-xl">Other</p>
                  )}
                  <ul className="mt-3 divide-y divide-border">
                    {lines.map((l) => {
                      const done = shop.done(l.key);
                      return (
                        <li key={l.key} className="flex items-center gap-3 py-2.5">
                          <button
                            onClick={() => shop.toggleDone(l.key)}
                            aria-label={done ? "Mark as not bought" : "Mark as bought"}
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition ${done ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}
                          >
                            {done && <Check className="h-4 w-4" />}
                          </button>
                          <span
                            className={`flex-1 ${done ? "text-muted-foreground line-through" : ""}`}
                          >
                            {l.text}
                          </span>
                          <button
                            onClick={() => shop.remove(l.key)}
                            aria-label="Remove"
                            className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        <Empty
          title="Your shopping list is empty"
          body="On any recipe, tap Shopping list to add what you're missing from your kitchen."
          cta={{ to: "/pantry", label: "Check my kitchen" }}
        />
      )}
      <DataBackup />
    </main>
  );
}

function Empty({
  title,
  body,
  cta,
}: {
  title: string;
  body: string;
  cta: { to: "/recipes" | "/pantry"; label: string };
}) {
  return (
    <div className="mt-8 rounded-3xl border border-dashed border-border p-10 text-center">
      <p className="font-display text-2xl">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-muted-foreground">{body}</p>
      <Link
        to={cta.to}
        className="mt-5 inline-flex rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground"
      >
        {cta.label}
      </Link>
    </div>
  );
}

function History() {
  const cooked = useCooked();
  const { all: ratings } = useRatings();
  const notes = useNotes();
  if (!cooked.log.length)
    return (
      <Empty
        title="Nothing cooked yet"
        body="Tap “I cooked this” on a recipe (or finish cook mode). Your history helps the daily menu avoid repeats and learn what you love."
        cta={{ to: "/recipes", label: "Find something to cook" }}
      />
    );
  const counts = new Map<string, number>();
  for (const e of cooked.log) counts.set(e.slug, (counts.get(e.slug) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
      <ul className="space-y-2">
        {cooked.log.slice(0, 60).map((e, i) => {
          const r = getRecipe(e.slug);
          if (!r) return null;
          const d = daysSince(e.date);
          const stars = ratings.get(e.slug) ?? 0;
          return (
            <li key={`${e.date}-${e.slug}-${i}`}>
              <Link
                to="/recipes/$slug"
                params={{ slug: r.slug }}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 hover:border-primary"
              >
                {r.image ? (
                  <img src={r.image} alt="" className="h-14 w-14 rounded-xl object-cover" />
                ) : (
                  <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-ink font-display text-gold">
                    {r.title[0]}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{r.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {d === 0
                      ? "Today"
                      : d === 1
                        ? "Yesterday"
                        : new Date(e.date).toLocaleDateString(undefined, {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                          })}
                    {notes.note(r.slug) ? " · has notes" : ""}
                  </p>
                </div>
                {stars > 0 && (
                  <span className="flex items-center gap-0.5 text-sm text-muted-foreground">
                    <Star className="h-4 w-4 fill-gold text-gold" /> {stars}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      <aside className="h-fit rounded-3xl border border-border bg-card p-6">
        <p className="font-display text-xl">Your kitchen in numbers</p>
        <p className="mt-3 font-display text-4xl">{cooked.log.length}</p>
        <p className="text-sm text-muted-foreground">
          meals cooked · {counts.size} different dishes
        </p>
        {top.length > 0 && (
          <>
            <p className="mt-5 text-sm font-semibold">Most cooked</p>
            <ol className="mt-2 space-y-1 text-sm">
              {top.map(([slug, n]) => (
                <li key={slug} className="flex justify-between gap-2">
                  <span className="truncate">{getRecipe(slug)?.title}</span>
                  <span className="text-muted-foreground">{n}×</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </aside>
    </div>
  );
}
