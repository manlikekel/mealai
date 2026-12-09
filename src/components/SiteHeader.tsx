import { Link } from "@tanstack/react-router";

export function SiteHeader() {
  const link =
    "rounded-full px-3 py-2 text-sm sm:px-4 font-medium text-ink-foreground/80 transition-colors hover:text-ink-foreground";
  const active = { className: "bg-ink-foreground/10 text-ink-foreground" };
  return (
    <header className="sticky top-0 z-30 bg-ink/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link to="/" className="font-display text-2xl font-semibold text-ink-foreground">
          Ọbẹ<span className="text-gold">.</span>
        </Link>
        <nav className="flex items-center gap-0.5 sm:gap-1">
          <Link to="/" className={link} activeProps={active} activeOptions={{ exact: true }}>
            Today
          </Link>
          <Link to="/recipes" className={link} activeProps={active}>
            Recipes
          </Link>
          <Link to="/pantry" className={`${link} bg-gold !text-accent-foreground hover:opacity-90`}>
            My kitchen
          </Link>
        </nav>
      </div>
    </header>
  );
}
