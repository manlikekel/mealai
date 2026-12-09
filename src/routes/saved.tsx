import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Copy, Heart, ShoppingBasket, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DataBackup } from "@/components/DataBackup";
import { RecipeCard } from "@/components/RecipeCard";
import { getRecipe, type Recipe } from "@/lib/recipes";
import { useFavorites, useShoppingList } from "@/lib/store";

export const Route = createFileRoute("/saved")({
  validateSearch: (s: Record<string, unknown>): { tab?: "shopping" | undefined } => ({
    tab: s["tab"] === "shopping" ? "shopping" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Saved — Ọbẹ" },
      { name: "description", content: "Your saved Nigerian recipes and shopping list." },
    ],
  }),
  component: SavedPage,
});

function SavedPage() {
  const fav = useFavorites();
  const shop = useShoppingList();
  const search = Route.useSearch();
  const [tab, setTab] = useState<"recipes" | "shopping">(search.tab ?? "recipes");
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
      await navigator.clipboard.writeText(`Shopping list (Ọbẹ)\n${text}`);
      toast.success("Copied — paste it into WhatsApp or Notes");
    } catch {
      toast.error("Couldn't copy on this device");
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-5 pt-10 md:pt-12">
      <h1 className="font-display text-4xl md:text-5xl">Saved</h1>

      <div className="mt-6 inline-flex rounded-full bg-secondary p-1">
        {(
          [
            ["recipes", `Recipes · ${saved.length}`, Heart],
            ["shopping", `Shopping list · ${open}`, ShoppingBasket],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${tab === key ? "bg-card shadow-sm" : "text-muted-foreground"}`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === "recipes" ? (
        saved.length ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
              <Copy className="h-4 w-4" /> Copy list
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
