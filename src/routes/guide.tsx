import { createFileRoute, Link } from "@tanstack/react-router";
import { Globe2, Search } from "lucide-react";
import { useState } from "react";
import { guide, guideKinds } from "@/data/ingredients";
import { useLang } from "@/lib/i18n";
import { recipes } from "@/lib/recipes";

export const Route = createFileRoute("/guide")({
  head: () => ({
    meta: [
      { title: "Ingredient guide — ChopWell" },
      {
        name: "description",
        content:
          "What ugu, ukpaka, ogbono, iru and other Nigerian ingredients are, and what to use if you're cooking abroad.",
      },
    ],
  }),
  component: GuidePage,
});

function GuidePage() {
  const { t } = useLang();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<string | null>(null);
  const term = q.toLowerCase().trim();
  const list = guide.filter(
    (g) =>
      (!kind || g.kind === kind) &&
      (!term || [g.name, ...g.aka, g.what, g.uses].join(" ").toLowerCase().includes(term)),
  );

  return (
    <main className="mx-auto max-w-6xl px-5 pt-10 md:pt-12">
      <h1 className="font-display text-4xl md:text-5xl">{t("guide.title")}</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">{t("guide.subtitle")}</p>

      <label className="relative mt-8 block">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search ugu, ogbono, iru…"
          className="w-full rounded-full border border-input bg-card py-3 pl-12 pr-4 outline-none focus:ring-2 focus:ring-ring"
        />
      </label>
      <div className="fade-x no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1 pr-10">
        {[null, ...guideKinds].map((k) => (
          <button
            key={k ?? "all"}
            onClick={() => setKind(k)}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-sm transition ${kind === k ? "border-ink bg-ink text-ink-foreground" : "border-border bg-card"}`}
          >
            {k ?? "All"}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {list.map((g) => {
          const used = recipes
            .filter((r) => g.match.some((m) => r.ingredients.join(" ").toLowerCase().includes(m)))
            .slice(0, 4);
          return (
            <article
              key={g.id}
              id={g.id}
              className="scroll-mt-24 rounded-3xl border border-border bg-card p-6 shadow-soft target:ring-2 target:ring-gold"
            >
              <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                {g.kind}
              </p>
              <h2 className="mt-1 font-display text-2xl">{g.name}</h2>
              {g.aka.length > 0 && (
                <p className="text-sm text-muted-foreground">Also: {g.aka.join(" · ")}</p>
              )}
              <p className="mt-3">{g.what}</p>
              <p className="mt-2 text-sm">
                <span className="font-semibold">{t("guide.usedIn")}:</span> {g.uses}
              </p>
              <p className="mt-3 flex gap-2 rounded-2xl bg-secondary p-3 text-sm">
                <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  <span className="font-semibold">{t("guide.abroad")}:</span> {g.abroad}
                </span>
              </p>
              {used.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {used.map((r) => (
                    <Link
                      key={r.slug}
                      to="/recipes/$slug"
                      params={{ slug: r.slug }}
                      className="rounded-full border border-border px-3 py-1 text-xs hover:border-primary hover:text-primary"
                    >
                      {r.title}
                    </Link>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
      {!list.length && (
        <p className="mt-10 text-center text-muted-foreground">No ingredient matches that.</p>
      )}
    </main>
  );
}
