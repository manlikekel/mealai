import { Link } from "@tanstack/react-router";
import { Clock } from "lucide-react";
import type { Recipe } from "@/lib/recipes";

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
    <Link
      to="/recipes/$slug"
      params={{ slug: recipe.slug }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-transform hover:-translate-y-1"
    >
      <div className="aspect-[4/3] overflow-hidden bg-muted">
        {recipe.image ? (
          <img
            src={recipe.image}
            alt={recipe.title}
            loading="lazy"
            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-ink font-display text-3xl text-gold">
            {recipe.title.charAt(0)}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <span className="text-xs font-semibold uppercase tracking-widest text-accent-foreground/70">
          {eyebrow ?? recipe.category}
        </span>
        <h3 className="font-display text-xl leading-tight text-foreground">{recipe.title}</h3>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" /> {recipe.prepMinutes + recipe.cookMinutes} min ·{" "}
          {recipe.difficulty}
        </p>
        {footer}
      </div>
    </Link>
  );
}
