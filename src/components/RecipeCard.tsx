import { Link } from "@tanstack/react-router";
import { Clock, Heart } from "lucide-react";
import type { Recipe } from "@/lib/recipes";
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
        toggle(slug);
      }}
      className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-md transition active:scale-90 ${on ? "bg-gold text-accent-foreground" : "bg-ink/40 text-white hover:bg-ink/60"} ${className}`}
    >
      <Heart className={`h-5 w-5 ${on ? "fill-current" : ""}`} />
    </button>
  );
}

export function RecipeCard({
  recipe,
  eyebrow,
  footer,
}: {
  recipe: Recipe;
  eyebrow?: string;
  footer?: React.ReactNode;
}) {
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <Link to="/recipes/$slug" params={{ slug: recipe.slug }} className="flex flex-1 flex-col">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {recipe.image ? (
            <img
              src={recipe.image}
              alt={recipe.title}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-ink font-display text-4xl text-gold">
              {recipe.title.charAt(0)}
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-ink/40 to-transparent" />
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-card/90 px-2.5 py-1 text-xs font-medium text-foreground backdrop-blur">
            <Clock className="h-3.5 w-3.5" /> {recipe.prepMinutes + recipe.cookMinutes} min
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-4 sm:p-5">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-accent-foreground/70">
            {eyebrow ?? recipe.category.replace(/^Nigerian /, "")}
          </span>
          <h3 className="font-display text-lg leading-tight text-foreground sm:text-xl">
            {recipe.title}
          </h3>
          <p className="text-sm text-muted-foreground">{recipe.difficulty}</p>
          {footer}
        </div>
      </Link>
      <FavoriteButton slug={recipe.slug} className="absolute right-3 top-3" />
    </div>
  );
}
