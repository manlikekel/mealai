import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  ShoppingBasket,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DietChips } from "@/components/DietChips";
import { TonightPrep } from "@/components/TonightPrep";
import { useLang } from "@/lib/i18n";
import { applyDiets, useDiet } from "@/lib/diet";
import { autoPlan, dayKey, planMeals, usePlan, weekDays, type PlanMeal } from "@/lib/plan";
import { usePantry } from "@/lib/pantry";
import { mealLabel, recipes } from "@/lib/recipes";
import { catLabel, fmtDuration, totalMinutes } from "@/lib/format";
import { useShoppingList } from "@/lib/store";

export const Route = createFileRoute("/plan")({
  head: () => ({
    meta: [
      { title: "Meal plan — ChopWell" },
      {
        name: "description",
        content:
          "Plan Nigerian breakfasts, lunches and dinners for the week and get one shopping list.",
      },
    ],
  }),
  component: PlanPage,
});

const norm = (s: string) => s.toLowerCase().trim().replace(/s$/, "");

function PlanPage() {
  const [offset, setOffset] = useState(0);
  const [picking, setPicking] = useState<{ day: string; meal: PlanMeal } | null>(null);
  const plan = usePlan();
  const { diet } = useDiet();
  const pantry = usePantry();
  const { t } = useLang();
  const shop = useShoppingList();
  const days = weekDays(offset);
  const keys = days.map(dayKey);
  const today = dayKey(new Date());
  const count = plan.countFor(keys);
  const range = `${days[0]!.toLocaleDateString(undefined, { day: "numeric", month: "short" })} – ${days[6]!.toLocaleDateString(undefined, { day: "numeric", month: "short" })}`;

  const fillWeek = () => {
    const pool = applyDiets(recipes, diet);
    const empty = keys.filter((k) => k >= today);
    const entries = autoPlan(
      empty,
      pool.length ? pool : recipes,
      Math.floor(Math.random() * 1000),
    ).filter((e) => !plan.get(e.day, e.meal));
    plan.fill(entries);
    toast.success(
      entries.length ? `Filled ${entries.length} empty meals` : "Your week is already full",
    );
  };

  const toShopping = () => {
    const haveKey = (line: string) =>
      pantry.items.some((p) => line.toLowerCase().includes(norm(p)));
    let added = 0;
    const seen = new Set<string>();
    for (const k of keys)
      for (const m of planMeals) {
        const r = plan.get(k, m);
        if (!r || seen.has(r.slug)) continue;
        seen.add(r.slug);
        const lines = r.ingredients.filter((l) => !haveKey(l));
        shop.addMany(r.slug, lines);
        added += lines.length;
      }
    toast.success(added ? `${added} items added to your shopping list` : "Nothing new to buy", {
      description: pantry.items.length ? "Skipped what's already in your kitchen." : undefined,
      action: { label: "Open list", onClick: () => (window.location.href = "/saved?tab=shopping") },
    });
  };

  return (
    <main className="mx-auto max-w-6xl px-5 pt-10 md:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
            {t("plan.eyebrow")}
          </p>
          <h1 className="mt-1 font-display text-4xl md:text-5xl">{t("plan.title")}</h1>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-secondary p-1">
          <button
            aria-label="Previous week"
            onClick={() => setOffset((o) => o - 1)}
            className="rounded-full p-2 hover:bg-card"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button onClick={() => setOffset(0)} className="px-2 text-sm font-medium">
            {offset === 0 ? t("plan.thisWeek") : range}
          </button>
          <button
            aria-label="Next week"
            onClick={() => setOffset((o) => o + 1)}
            className="rounded-full p-2 hover:bg-card"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-6 empty:hidden">
        <TonightPrep compact />
      </div>

      <div className="mt-6">
        <DietChips />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={fillWeek}
          className="inline-flex items-center gap-2 rounded-full bg-gold px-4 py-2.5 text-sm font-semibold text-accent-foreground"
        >
          <Sparkles className="h-4 w-4" /> {t("plan.fill")}
        </button>
        <button
          onClick={toShopping}
          disabled={!count}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-40"
        >
          <ShoppingBasket className="h-4 w-4" /> {t("plan.weekList")}
        </button>
        {count > 0 && (
          <button
            onClick={() => plan.clearDays(keys)}
            className="inline-flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" /> {t("plan.clearWeek")}
          </button>
        )}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-7 lg:gap-3">
        {days.map((d, i) => {
          const k = keys[i]!;
          const isToday = k === today;
          const past = k < today;
          return (
            <section
              key={k}
              className={`rounded-3xl border p-4 lg:p-3 ${isToday ? "border-gold bg-card shadow-soft" : "border-border bg-card/60"} ${past ? "opacity-60" : ""}`}
            >
              <p className="flex items-baseline justify-between">
                <span className="font-display text-lg">
                  {d.toLocaleDateString(undefined, { weekday: "long" })}
                </span>
                <span className="text-xs text-muted-foreground">
                  {isToday
                    ? "Today"
                    : d.toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                </span>
              </p>
              <div className="mt-3 space-y-2">
                {planMeals.map((m) => {
                  const r = plan.get(k, m);
                  return r ? (
                    <div
                      key={m}
                      className="group relative flex items-center gap-3 rounded-2xl bg-secondary/70 p-2 lg:flex-col lg:items-start lg:gap-1.5"
                    >
                      <Link
                        to="/recipes/$slug"
                        params={{ slug: r.slug }}
                        className="flex min-w-0 flex-1 items-center gap-3 lg:w-full lg:flex-col lg:items-start lg:gap-1.5"
                      >
                        {r.image ? (
                          <img
                            src={r.image}
                            alt=""
                            loading="lazy"
                            className="h-12 w-12 shrink-0 rounded-xl object-cover lg:h-16 lg:w-full"
                          />
                        ) : (
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ink font-display text-gold lg:h-16 lg:w-full">
                            {r.title[0]}
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                            {t(`meal.${m}`)}
                          </span>
                          <span className="line-clamp-2 text-sm font-medium leading-snug">
                            {r.title}
                          </span>
                        </span>
                      </Link>
                      <button
                        aria-label={`Remove ${r.title}`}
                        onClick={() => plan.remove(k, m)}
                        className="rounded-full p-1.5 text-muted-foreground hover:bg-card lg:absolute lg:right-1 lg:top-1 lg:bg-card/80"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      key={m}
                      onClick={() => setPicking({ day: k, meal: m })}
                      className="flex w-full items-center gap-2 rounded-2xl border border-dashed border-border px-3 py-3 text-sm text-muted-foreground transition hover:border-primary hover:text-primary"
                    >
                      <Plus className="h-4 w-4" /> {t(`meal.${m}`)}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {picking && <Picker slot={picking} onClose={() => setPicking(null)} />}
    </main>
  );
}

function Picker({ slot, onClose }: { slot: { day: string; meal: PlanMeal }; onClose: () => void }) {
  const plan = usePlan();
  const { diet } = useDiet();
  const [q, setQ] = useState("");
  const pool = applyDiets(recipes, diet).filter((r) => r.mealTimes.includes(slot.meal));
  const list = pool
    .filter((r) => !q || r.title.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 40);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-3xl bg-card pb-[env(safe-area-inset-bottom)] shadow-soft sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 p-5 pb-3">
          <p className="flex items-center gap-2 font-display text-2xl">
            <CalendarDays className="h-5 w-5 text-gold" /> Pick {mealLabel[slot.meal].toLowerCase()}
          </p>
          <button
            aria-label="Close"
            onClick={onClose}
            className="rounded-full p-1.5 hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-5">
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search dishes…"
            className="w-full rounded-full border border-input bg-background px-4 py-2.5 outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <ul className="mt-3 flex-1 overflow-y-auto px-3 pb-4">
          {list.map((r) => (
            <li key={r.slug}>
              <button
                onClick={() => {
                  plan.assign(slot.day, slot.meal, r.slug);
                  onClose();
                }}
                className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-muted"
              >
                {r.image ? (
                  <img
                    src={r.image}
                    alt=""
                    loading="lazy"
                    className="h-12 w-12 rounded-xl object-cover"
                  />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-ink font-display text-gold">
                    {r.title[0]}
                  </span>
                )}
                <span>
                  <span className="block font-medium">{r.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {fmtDuration(totalMinutes(r))} · {catLabel(r.category)}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {!list.length && (
            <li className="p-4 text-center text-sm text-muted-foreground">No dishes match.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
