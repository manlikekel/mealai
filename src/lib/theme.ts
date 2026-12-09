import { useEffect } from "react";
import { useStoredList } from "@/lib/store";

export type Theme = "light" | "dark" | "system";

/** Runs in <head> before the page paints, so dark mode never flashes white. */
export const themeBootScript = `(function(){try{var t=JSON.parse(localStorage.getItem("obe.theme.v1")||"[]")[0]||"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

export function useTheme() {
  const { items, set } = useStoredList("obe.theme.v1");
  const theme = (
    ["light", "dark", "system"].includes(items[0] ?? "") ? items[0] : "system"
  ) as Theme;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && mq.matches);
      document.documentElement.classList.toggle("dark", dark);
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", dark ? "#0a1610" : "#0c1e16");
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  return { theme, setTheme: (t: Theme) => set(() => [t]) };
}
