import { CheckCircle2, NotebookPen, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { daysSince, useCooked, useNotes, useRatings } from "@/lib/history";
import { useLang } from "@/lib/i18n";

const when = (iso: string) => {
  const d = daysSince(iso);
  return d === 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
};

/** The cook's own record for a recipe: cooked log, star rating and private notes (all on this device). */
export function YourTake({ slug }: { slug: string }) {
  const { t } = useLang();
  const cooked = useCooked();
  const ratings = useRatings();
  const notes = useNotes();
  const stars = ratings.rating(slug);
  const saved = notes.note(slug);
  const [draft, setDraft] = useState(saved);
  useEffect(() => setDraft(saved), [saved]);
  const last = cooked.last(slug);
  const times = cooked.timesCooked(slug);
  const today = cooked.cookedToday(slug);

  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
      <h2 className="font-display text-2xl">{t("recipe.yourTake")}</h2>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          onClick={() => {
            if (today) {
              cooked.undoToday(slug);
              return;
            }
            cooked.markCooked(slug);
            toast.success("Nice one! Logged as cooked today", {
              description: stars
                ? undefined
                : "Rate it below so your daily picks learn what you like.",
            });
          }}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition ${today ? "bg-primary/10 text-primary" : "bg-primary text-primary-foreground"}`}
        >
          <CheckCircle2 className="h-4 w-4" />{" "}
          {today ? t("recipe.cookedToday") : t("recipe.cookedThis")}
        </button>
        {times > 0 && last && (
          <span className="text-sm text-muted-foreground">
            {t("recipe.cookedTimes", { n: times, when: when(last) })}
          </span>
        )}
      </div>

      <p className="mt-6 text-sm font-semibold">{t("recipe.rating")}</p>
      <div className="mt-2 flex gap-1" role="radiogroup" aria-label={t("recipe.rating")}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            role="radio"
            aria-checked={stars === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => ratings.rate(slug, stars === n ? 0 : n)}
            className="rounded-full p-1 transition active:scale-90"
          >
            <Star
              className={`h-7 w-7 ${n <= stars ? "fill-gold text-gold" : "text-muted-foreground/40"}`}
            />
          </button>
        ))}
      </div>
      {stars > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">
          {stars >= 4
            ? "We'll suggest this more often."
            : stars <= 2
              ? "We'll stop suggesting this in your daily menu."
              : "Thanks — noted."}
        </p>
      )}

      <label
        className="mt-6 flex items-center gap-2 text-sm font-semibold"
        htmlFor={`note-${slug}`}
      >
        <NotebookPen className="h-4 w-4" /> {t("recipe.notes")}
      </label>
      <textarea
        id={`note-${slug}`}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => draft !== saved && notes.save(slug, draft)}
        rows={3}
        placeholder={t("recipe.notesPlaceholder")}
        className="mt-2 w-full resize-y rounded-2xl border border-input bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
      {draft !== saved && (
        <button
          onClick={() => {
            notes.save(slug, draft);
            toast.success("Note saved");
          }}
          className="mt-2 rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground"
        >
          {t("save")}
        </button>
      )}
    </section>
  );
}
