import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Copy,
  Minus,
  PartyPopper,
  Plus,
  Search,
  ShoppingBasket,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { baseServings, scaleLine } from "@/lib/diet";
import { useLang } from "@/lib/i18n";
import { getRecipe, recipes, type Recipe } from "@/lib/recipes";
import { useShoppingList, useStoredList } from "@/lib/store";

export const Route = createFileRoute("/party")({
  head: () => ({
    meta: [
      { title: "Party mode — ChopWell" },
      {
        name: "description",
        content:
          "Plan an owambe, Christmas or birthday menu for your crowd and get one combined shopping list.",
      },
    ],
  }),
  component: PartyPage,
});

const presets: { name: string; blurb: string; slugs: string[] }[] = [
  {
    name: "Owambe classic",
    blurb: "Party jollof, fried rice, moi moi, dodo and chicken, with chapman.",
    slugs: [
      "nigerian-jollof-rice",
      "fried-rice",
      "nigerian-moi-moi",
      "nigerian-fried-plantain-dodo",
      "grilled-broiled-chicken-also-fried-chicken",
      "nigerian-chapman",
    ],
  },
  {
    name: "Christmas lunch",
    blurb: "Jollof, fried rice, roast chicken, Nigerian salad, coleslaw and zobo.",
    slugs: [
      "nigerian-jollof-rice",
      "fried-rice",
      "roasted-whole-chicken",
      "nigerian-salad",
      "coleslaw",
      "zobo-roselle-drink",
    ],
  },
  {
    name: "Small chops platter",
    blurb: "Puff puff, spring rolls, samosa, mini sausage rolls and chin chin.",
    slugs: [
      "nigerian-puff-puff-kpof-kpof",
      "spring-rolls",
      "samosa-an-indian-import",
      "mini-sausage-rolls",
      "nigerian-chin-chin",
      "beef-skewers",
    ],
  },
  {
    name: "Soup & swallow party",
    blurb: "Egusi, efo riro and pepper soup with pounded yam and eba.",
    slugs: ["egusi-melon-soup", "efo-riro", "goat-meat-peppersoup", "pounded-yam", "garri-or-eba"],
  },
];

/**
 * At a party people take a bit of several dishes, so each dish is scaled to
 * guests × share (full portion with one or two mains, less with a bigger spread).
 */
const shareFor = (dishes: number) => (dishes <= 2 ? 1 : dishes <= 4 ? 0.6 : 0.45);

function PartyPage() {
  const { t } = useLang();
  const store = useStoredList("obe.party.v1");
  const guests = Number(store.items.find((e) => e.startsWith("guests:"))?.slice(7)) || 30;
  const slugs = store.items.filter((e) => !e.includes(":"));
  const dishes = slugs.map(getRecipe).filter((r): r is Recipe => !!r);
  const shop = useShoppingList();
  const [picking, setPicking] = useState(false);
  const share = shareFor(dishes.length);

  const setGuests = (n: number) =>
    store.set((prev) => [
      `guests:${Math.max(2, Math.min(1000, n))}`,
      ...prev.filter((e) => !e.startsWith("guests:")),
    ]);
  const setDishes = (list: string[]) =>
    store.set((prev) => [...prev.filter((e) => e.includes(":")), ...list]);
  const factor = (r: Recipe) => (guests * share) / baseServings(r.servings);

  const lines = dishes.flatMap((r) =>
    r.ingredients.map((l) => ({ slug: r.slug, title: r.title, text: scaleLine(l, factor(r)) })),
  );

  const toShopping = () => {
    for (const r of dishes)
      shop.addMany(
        r.slug,
        r.ingredients.map((l) => scaleLine(l, factor(r))),
      );
    toast.success(`${lines.length} items added to your shopping list`, {
      action: { label: "Open list", onClick: () => (window.location.href = "/saved?tab=shopping") },
    });
  };
  const copy = async () => {
    const text = dishes
      .map(
        (r) => `${r.title}\n${r.ingredients.map((l) => `• ${scaleLine(l, factor(r))}`).join("\n")}`,
      )
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(
        `Party shopping list for ${guests} guests (ChopWell)\n\n${text}`,
      );
      toast.success("Copied — paste it into WhatsApp");
    } catch {
      toast.error("Couldn't copy on this device");
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-5 pt-10 md:pt-12">
      <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
        <PartyPopper className="h-4 w-4" /> {t("party.title")}
      </p>
      <h1 className="mt-1 font-display text-4xl md:text-5xl">Cook for a crowd</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Pick your dishes, set the number of guests, and every recipe is scaled for you with one
        combined shopping list.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <section className="space-y-6">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-soft">
            <p className="flex items-center gap-2 font-medium">
              <Users className="h-5 w-5 text-primary" /> {t("party.guests")}
            </p>
            <div className="mt-4 flex items-center gap-3">
              <button
                aria-label="Fewer guests"
                onClick={() => setGuests(guests - 5)}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary"
              >
                <Minus className="h-5 w-5" />
              </button>
              <input
                type="number"
                inputMode="numeric"
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value) || 2)}
                className="w-28 rounded-2xl border border-input bg-background py-2 text-center font-display text-4xl outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                aria-label="More guests"
                onClick={() => setGuests(guests + 5)}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {[20, 50, 100, 200].map((n) => (
                <button
                  key={n}
                  onClick={() => setGuests(n)}
                  className={`rounded-full border px-3 py-1 text-sm ${guests === n ? "border-primary bg-primary/10 text-primary" : "border-border"}`}
                >
                  {n}
                </button>
              ))}
            </div>
            {dishes.length > 2 && (
              <p className="mt-4 text-xs text-muted-foreground">
                With {dishes.length} dishes, each is scaled to about {Math.round(share * 100)}% of a
                full portion per guest, since people take some of each.
              </p>
            )}
          </div>

          <div>
            <p className="font-display text-2xl">Start from a menu</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {presets.map((p) => (
                <button
                  key={p.name}
                  onClick={() => {
                    setDishes(p.slugs.filter((s) => getRecipe(s)));
                    toast.success(`${p.name} menu loaded`);
                  }}
                  className="rounded-2xl border border-border bg-card p-4 text-left transition hover:border-primary"
                >
                  <p className="font-medium">{p.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{p.blurb}</p>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-display text-2xl">{t("party.menu")}</p>
            <div className="flex gap-2">
              <button
                onClick={() => setPicking(true)}
                className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium"
              >
                <Plus className="h-4 w-4" /> {t("party.addDish")}
              </button>
              {dishes.length > 0 && (
                <button
                  onClick={() => setDishes([])}
                  className="inline-flex items-center gap-1 px-2 text-sm text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {dishes.length === 0 ? (
            <div className="mt-4 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
              Load a ready-made menu or add dishes one by one.
            </div>
          ) : (
            <>
              <ul className="mt-4 space-y-3">
                {dishes.map((r) => (
                  <li
                    key={r.slug}
                    className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3"
                  >
                    {r.image ? (
                      <img src={r.image} alt="" className="h-14 w-14 rounded-xl object-cover" />
                    ) : (
                      <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-ink font-display text-gold">
                        {r.title[0]}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <Link
                        to="/recipes/$slug"
                        params={{ slug: r.slug }}
                        className="font-medium hover:underline"
                      >
                        {r.title}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        ×{(Math.round(factor(r) * 10) / 10).toString()} of the recipe ·{" "}
                        {r.ingredients.length} ingredients
                      </p>
                    </div>
                    <button
                      aria-label={`Remove ${r.title}`}
                      onClick={() => setDishes(slugs.filter((s) => s !== r.slug))}
                      className="rounded-full p-2 text-muted-foreground hover:bg-muted"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  onClick={toShopping}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground"
                >
                  <ShoppingBasket className="h-4 w-4" /> {t("party.toList")}
                </button>
                <button
                  onClick={copy}
                  className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-3 text-sm font-medium"
                >
                  <Copy className="h-4 w-4" /> Copy for WhatsApp
                </button>
              </div>

              <details className="mt-6 rounded-3xl border border-border bg-card p-5">
                <summary className="cursor-pointer font-medium">
                  Preview the full list ({lines.length} items)
                </summary>
                <div className="mt-4 space-y-4">
                  {dishes.map((r) => (
                    <div key={r.slug}>
                      <p className="text-sm font-semibold">{r.title}</p>
                      <ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">
                        {r.ingredients.map((l, i) => (
                          <li key={i}>{scaleLine(l, factor(r))}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </details>
              <p className="mt-3 text-xs text-muted-foreground">
                Big batches: cook in several pots and adjust salt, pepper and stock cubes to taste.
              </p>
            </>
          )}
        </section>
      </div>

      {picking && (
        <DishPicker
          chosen={slugs}
          onPick={(s) => setDishes(slugs.includes(s) ? slugs : [...slugs, s])}
          onClose={() => setPicking(false)}
        />
      )}
    </main>
  );
}

function DishPicker({
  chosen,
  onPick,
  onClose,
}: {
  chosen: string[];
  onPick: (s: string) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const list = recipes.filter(
    (r) =>
      !r.category.startsWith("Kids") && (!q || r.title.toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-3xl bg-card pb-[env(safe-area-inset-bottom)] shadow-soft sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-5 pb-3">
          <p className="font-display text-2xl">Add dishes</p>
          <button
            aria-label="Close"
            onClick={onClose}
            className="rounded-full p-1.5 hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <label className="relative mx-5 block">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search dishes…"
            className="w-full rounded-full border border-input bg-background py-2.5 pl-10 pr-4 outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <ul className="mt-3 flex-1 overflow-y-auto px-3 pb-4">
          {list.map((r) => {
            const on = chosen.includes(r.slug);
            return (
              <li key={r.slug}>
                <button
                  onClick={() => onPick(r.slug)}
                  disabled={on}
                  className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-muted disabled:opacity-50"
                >
                  {r.image ? (
                    <img src={r.image} alt="" className="h-11 w-11 rounded-xl object-cover" />
                  ) : (
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink font-display text-gold">
                      {r.title[0]}
                    </span>
                  )}
                  <span className="flex-1 font-medium">{r.title}</span>
                  {on ? (
                    <span className="text-xs text-primary">Added</span>
                  ) : (
                    <Plus className="h-4 w-4 text-muted-foreground" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
