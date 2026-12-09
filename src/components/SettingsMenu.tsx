import { Link } from "@tanstack/react-router";
import { BookOpenText, Check, Monitor, Moon, PartyPopper, Settings2, Sun, X } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { InstallButton } from "@/components/InstallButton";
import { languages, useLang } from "@/lib/i18n";
import { useTheme, type Theme } from "@/lib/theme";

export function SettingsMenu() {
  const [open, setOpen] = useState(false);
  const { lang, setLang, t } = useLang();
  const { theme, setTheme } = useTheme();
  const themes: { key: Theme; label: string; icon: typeof Sun }[] = [
    { key: "light", label: t("theme.light"), icon: Sun },
    { key: "dark", label: t("theme.dark"), icon: Moon },
    { key: "system", label: t("theme.system"), icon: Monitor },
  ];

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label={t("settings.title")}
        className="flex h-9 w-9 items-center justify-center rounded-full text-ink-foreground/80 transition hover:bg-ink-foreground/10 hover:text-ink-foreground"
      >
        <Settings2 className="h-5 w-5" />
      </button>
      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex justify-end bg-ink/50 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          >
            <aside
              className="flex h-full w-full max-w-sm flex-col overflow-y-auto bg-card p-6 pt-[max(1.5rem,env(safe-area-inset-top))] text-foreground shadow-soft animate-in slide-in-from-right duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <p className="font-display text-2xl">{t("settings.title")}</p>
                <button
                  aria-label="Close"
                  onClick={() => setOpen(false)}
                  className="rounded-full p-2 hover:bg-muted"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-2">
                <Link
                  to="/party"
                  onClick={() => setOpen(false)}
                  className="flex flex-col gap-2 rounded-2xl bg-secondary p-4 hover:bg-muted"
                >
                  <PartyPopper className="h-5 w-5 text-accent-foreground dark:text-gold" />
                  <span className="font-medium">{t("nav.party")}</span>
                </Link>
                <Link
                  to="/guide"
                  onClick={() => setOpen(false)}
                  className="flex flex-col gap-2 rounded-2xl bg-secondary p-4 hover:bg-muted"
                >
                  <BookOpenText className="h-5 w-5 text-accent-foreground dark:text-gold" />
                  <span className="font-medium">{t("nav.guide")}</span>
                </Link>
              </div>

              <p className="mt-8 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                {t("settings.theme")}
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {themes.map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    onClick={() => setTheme(key)}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border py-3 text-sm transition ${theme === key ? "border-primary bg-primary/10 text-primary" : "border-border"}`}
                  >
                    <Icon className="h-5 w-5" /> {label}
                  </button>
                ))}
              </div>

              <p className="mt-8 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                {t("settings.language")}
              </p>
              <ul className="mt-3 space-y-1">
                {languages.map((l) => (
                  <li key={l.code}>
                    <button
                      onClick={() => setLang(l.code)}
                      className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left transition ${lang === l.code ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted"}`}
                    >
                      {l.label} {lang === l.code && <Check className="h-4 w-4" />}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">
                Recipes stay in the cookbook's English; menus and buttons change language.
              </p>

              <div className="mt-8">
                <InstallButton />
              </div>
            </aside>
          </div>,
          document.body,
        )}
    </>
  );
}
