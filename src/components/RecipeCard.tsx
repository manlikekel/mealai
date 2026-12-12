import { Link } from "@tanstack/react-router";
import { CheckCircle2, Clock, Heart, Star } from "lucide-react";
import { useState } from "react";
import {
  catLabel,
  fmtDuration,
  haptic,
  placeholderFor,
  smallImage,
  speedOf,
  totalMinutes,
} from "@/lib/format";
import { useCooked, useRatings } from "@/lib/history";
import { useLang } from "@/lib/i18n";
import { usePantry } from "@/lib/pantry";
import type { MealTime, Recipe } from "@/lib/recipes";
import { useFavorites } from "@/lib/store";

export function FavoriteButton({ slug, className = "" }: { slug: string; className?: string }) {
  const { isFavorite, toggle } = useFavorites();
  const on = isFavorite(slug);
  return (
    <button
      type="button"
      aria-label={on ? "Remove from saved" : "Save recipe"}
      aria-pressed={on}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        haptic();
        toggle(slug);
      }}
      className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-md transition active:scale-90 ${on ? "bg-gold text-accent-foreground" : "bg-ink/40 text-white hover:bg-ink/60"} ${className}`}
    >
      <Heart className={`h-5 w-5 transition ${on ? "scale-110 fill-current" : ""}`} />
    </button>
  );
}

/** Photo with a blurred preview underneath that fades into the real image once it loads. */
export function DishImage({
  recipe,
  sizes = "(min-width: 1024px) 360px, (min-width: 640px) 45vw, 100vw",
  className = "",
  eager = false,
}: {
  recipe: Recipe;
  sizes?: string;
  className?: string;
  eager?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const ph = placeholderFor(recipe.slug);
  if (!recipe.image)
    return (
      <div
        className={`flex h-full w-full items-center justify-center bg-ink font-display text-4xl text-gold ${className}`}
      >
        {recipe.title.charAt(0)}
      </div>
    );
  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-muted bg-cover bg-center ${className}`}
      style={ph ? { backgroundImage: `url(${ph})` } : undefined}
    >
      {ph && <div className="absolute inset-0 backdrop-blur-xl" />}
      <img
        src={smallImage(recipe)}
        srcSet={`${smallImage(recipe)} 480w, ${recipe.image} 1024w`}
        sizes={sizes}
        alt={recipe.title}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        ref={(el) => {
          if (el?.complete && el.naturalWidth) setLoaded(true);
        }}
        onLoad={() => setLoaded(true)}
        className={`relative h-full w-full object-cover transition duration-700 group-hover:scale-105 ${loaded ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}

const norm = (s: string) => s.toLowerCase().trim().replace(/s$/, "");

export function RecipeCard({
  recipe,
  eyebrow,
  footer,
  compact = false,
}: {
  recipe: Recipe;
  eyebrow?: string;
  footer?: React.ReactNode;
  compact?: boolean;
}) {
  const { t } = useLang();
  const { rating } = useRatings();
  const cooked = useCooked();
  const pantry = usePantry();
  const stars = rating(recipe.slug);
  const times = cooked.timesCooked(recipe.slug);
  const speed = speedOf(recipe);
  const keys = recipe.keyIngredients;
  const have = pantry.items.length
    ? keys.filter((k) =>
        pantry.items.some((p) => norm(k).includes(norm(p)) || norm(p).includes(norm(k))),
      ).length
    : -1;

  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <Link to="/recipes/$slug" params={{ slug: recipe.slug }} className="flex flex-1 flex-col">
        <div className="relative aspect-[4/3] overflow-hidden">
          <DishImage recipe={recipe} />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink/50 to-transparent" />
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-card/95 px-2 py-0.5 text-[11px] font-semibold text-foreground backdrop-blur sm:bottom-3 sm:left-3 sm:px-2.5 sm:py-1 sm:text-xs">
            <Clock className="h-3.5 w-3.5" /> {fmtDuration(totalMinutes(recipe))}
          </span>
          {speed.tone !== "medium" && (
            <span
              className={`absolute bottom-3 right-3 hidden rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur sm:inline-block ${speed.tone === "quick" ? "bg-primary text-primary-foreground" : "bg-ink/70 text-ink-foreground"}`}
            >
              {speed.label}
            </span>
          )}
        </div>
        <div
          className={`flex flex-1 flex-col gap-1 sm:gap-1.5 ${compact ? "p-3 sm:p-4" : "p-3 sm:p-5"}`}
        >
          <span className="truncate text-[10px] font-semibold uppercase tracking-widest text-muted-foreground sm:text-[11px]">
            {eyebrow ?? catLabel(recipe.category)}
          </span>
          <h3 className="line-clamp-2 font-display text-base leading-tight text-foreground sm:text-xl">
            {recipe.title}
          </h3>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground sm:gap-x-2 sm:text-sm">
            <span>{recipe.difficulty}</span>
            {stars > 0 && (
              <span className="inline-flex items-center gap-0.5 font-medium text-foreground">
                · <Star className="h-3.5 w-3.5 fill-gold text-gold" /> {stars}
              </span>
            )}
            {times > 0 && (
              <span className="inline-flex items-center gap-1 text-primary">
                · <CheckCircle2 className="h-3.5 w-3.5" /> Cooked {times}×
              </span>
            )}
          </div>
          {!compact && (
            <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1.5 sm:pt-2">
              {recipe.mealTimes.slice(0, 3).map((m) => (
                <span
                  key={m}
                  className="hidden rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground sm:inline-block"
                >
                  {t(`meal.${m as MealTime}`)}
                </span>
              ))}
              {have >= 0 && keys.length > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold sm:ml-auto ${have === keys.length ? "bg-primary/15 text-primary" : "text-muted-foreground"}`}
                >
                  Have {have}/{keys.length}
                </span>
              )}
            </div>
          )}
          {footer}
        </div>
      </Link>
      <FavoriteButton
        slug={recipe.slug}
        className="absolute right-2 top-2 !h-9 !w-9 sm:right-3 sm:top-3 sm:!h-10 sm:!w-10"
      />
    </div>
  );
}
