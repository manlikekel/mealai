import { useCallback, useEffect, useState } from "react";

/** A small list kept in localStorage and shared live across components on the page. */
const EVENT = "obe:store";

function read(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function useStoredList(key: string) {
  const [items, setItems] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setItems(read(key));
    sync();
    setReady(true);
    const onEvent = (e: Event) => {
      if ((e as CustomEvent<string>).detail === key) sync();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) sync();
    };
    window.addEventListener(EVENT, onEvent);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT, onEvent);
      window.removeEventListener("storage", onStorage);
    };
  }, [key]);

  const set = useCallback(
    (next: (prev: string[]) => string[]) => {
      const out = next(read(key));
      try {
        window.localStorage.setItem(key, JSON.stringify(out));
      } catch {
        /* storage unavailable */
      }
      setItems(out);
      window.dispatchEvent(new CustomEvent(EVENT, { detail: key }));
    },
    [key],
  );

  return { items, ready, set };
}

export function useFavorites() {
  const { items, ready, set } = useStoredList("obe.favorites.v1");
  return {
    favorites: items,
    ready,
    isFavorite: (slug: string) => items.includes(slug),
    toggle: (slug: string) =>
      set((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [slug, ...prev])),
  };
}

/** Shopping list lines are stored as "recipe-slug::item text" so each item remembers its recipe. */
export function useShoppingList() {
  const { items, ready, set } = useStoredList("obe.shopping.v1");
  const { items: doneItems, set: setDone } = useStoredList("obe.shopping-done.v1");
  return {
    lines: items.map((line) => {
      const [slug, ...rest] = line.split("::");
      return {
        key: line,
        slug: rest.length ? (slug ?? "") : "",
        text: rest.length ? rest.join("::") : line,
      };
    }),
    ready,
    done: (key: string) => doneItems.includes(key),
    toggleDone: (key: string) =>
      setDone((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key])),
    addMany: (slug: string, texts: string[]) =>
      set((prev) => Array.from(new Set([...prev, ...texts.map((t) => `${slug}::${t}`)]))),
    remove: (key: string) => set((prev) => prev.filter((k) => k !== key)),
    clearDone: () => {
      set((prev) => prev.filter((k) => !doneItems.includes(k)));
      setDone(() => []);
    },
    clearAll: () => {
      set(() => []);
      setDone(() => []);
    },
  };
}
