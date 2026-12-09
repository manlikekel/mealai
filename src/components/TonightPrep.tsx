import { Link } from "@tanstack/react-router";
import { BellRing, Droplets, Snowflake, Sparkles, Timer } from "lucide-react";
import { toast } from "sonner";
import { useLang } from "@/lib/i18n";
import { dayKey, planMeals, usePlan } from "@/lib/plan";
import { downloadIcs, prepFor, reminderIcs, type Prep } from "@/lib/reminders";

const icon = { defrost: Snowflake, soak: Droplets, marinate: Sparkles, ferment: Timer } as const;

/** Night-before prep for tomorrow's planned meals, with a calendar reminder the phone itself will ring. */
export function TonightPrep({ compact = false }: { compact?: boolean }) {
  const plan = usePlan();
  const { t } = useLang();
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const key = dayKey(tomorrow);
  const dishes = planMeals.map((m) => plan.get(key, m)).filter((r) => r !== undefined);
  const preps: Prep[] = dishes.flatMap((r) => prepFor(r));
  if (!plan.ready || !preps.length) return null;

  const remind = () => {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 20, 0);
    if (at.getTime() < now.getTime() + 10 * 60000) at.setTime(now.getTime() + 15 * 60000);
    downloadIcs(reminderIcs(preps, at));
    toast.success("Open the downloaded file to add the reminder to your calendar", {
      description: `It will ring at ${at.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} tonight.`,
    });
  };

  return (
    <div
      className={`rounded-3xl border border-gold/40 bg-gold/10 ${compact ? "p-5" : "p-6 md:p-8"}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-accent-foreground/80 dark:text-gold">
            {t("home.tonight")}
          </p>
          <p className="mt-1 font-display text-2xl">
            {dishes.length === 1
              ? dishes[0]!.title
              : `${dishes.length} dishes planned for tomorrow`}
          </p>
        </div>
        <button
          onClick={remind}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          <BellRing className="h-4 w-4" /> {t("plan.reminder")}
        </button>
      </div>
      <ul className="mt-4 space-y-2">
        {preps.map((p, i) => {
          const Icon = icon[p.kind];
          return (
            <li key={i} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-card">
                <Icon className="h-4 w-4 text-primary" />
              </span>
              <span>
                {p.text}{" "}
                <Link
                  to="/recipes/$slug"
                  params={{ slug: p.slug }}
                  className="text-sm text-muted-foreground underline-offset-2 hover:underline"
                >
                  — {p.title}
                </Link>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
