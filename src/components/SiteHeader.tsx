import { Link } from "@tanstack/react-router";
import { BookOpen, CalendarDays, ChefHat, Heart, Sun } from "lucide-react";
import { InstallButton } from "@/components/InstallButton";
import { SettingsMenu } from "@/components/SettingsMenu";
import { useLang } from "@/lib/i18n";
import { useFavorites, useShoppingList } from "@/lib/store";

const navItems = [
  { to: "/", label: "nav.today", icon: Sun, exact: true },
  { to: "/recipes", label: "nav.recipes", icon: BookOpen, exact: false },
  { to: "/pantry", label: "nav.kitchen", icon: ChefHat, exact: false },
  { to: "/plan", label: "nav.plan", icon: CalendarDays, exact: false },
  { to: "/saved", label: "nav.saved", icon: Heart, exact: false },
] as const;

export function SiteHeader() {
  const { favorites } = useFavorites();
  const { lines } = useShoppingList();
  const { t } = useLang();
  const savedCount = favorites.length + lines.length;

  return (
    <header className="sticky top-0 z-30 border-b border-ink-foreground/5 bg-ink pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link to="/" className="font-display text-2xl font-semibold text-ink-foreground">
          Chop<span className="text-gold">Well</span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map(({ to, label, exact }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact }}
              className="relative rounded-full px-4 py-2 text-sm font-medium text-ink-foreground/75 transition-colors hover:text-ink-foreground"
              activeProps={{ className: "bg-ink-foreground/10 !text-ink-foreground" }}
            >
              {t(label)}
              {to === "/saved" && savedCount > 0 && (
                <span className="ml-1.5 rounded-full bg-gold px-1.5 text-xs font-semibold text-accent-foreground">
                  {savedCount}
                </span>
              )}
            </Link>
          ))}
          <span className="ml-2">
            <InstallButton />
          </span>
          <SettingsMenu />
        </nav>
        <div className="flex items-center gap-1 md:hidden">
          <InstallButton />
          <SettingsMenu />
        </div>
      </div>
    </header>
  );
}

/** App-style tab bar on phones. */
export function BottomNav() {
  const { favorites } = useFavorites();
  const { lines } = useShoppingList();
  const { t } = useLang();
  const savedCount = favorites.length + lines.length;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {navItems.map(({ to, label, icon: Icon, exact }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact }}
            className="group flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium text-muted-foreground"
            activeProps={{ className: "!text-primary", "data-active": "true" } as never}
          >
            <span className="relative flex h-8 w-12 items-center justify-center rounded-full transition group-data-[active=true]:bg-primary/10">
              <Icon className="h-5 w-5" />
              {to === "/saved" && savedCount > 0 && (
                <span className="absolute right-2 top-0 h-2 w-2 rounded-full bg-gold" />
              )}
            </span>
            <span className="max-w-full truncate px-1">{t(label)}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
