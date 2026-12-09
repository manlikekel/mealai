import { useStoredList } from "@/lib/store";

/**
 * Each device gets its own random seed the first time the app opens, so two people
 * don't see the same "today's menu". Shuffling bumps a per-day counter; it resets tomorrow.
 * Stored as ["<deviceSeed>", "<YYYY-MM-DD>:<shuffles>"].
 */
export function useDailySeed(today: string) {
  const { items, ready, set } = useStoredList("obe.seed.v1");

  const ensure = (prev: string[]) => {
    const device =
      prev[0] && /^\d+$/.test(prev[0]) ? prev[0] : String(Math.floor(Math.random() * 2 ** 31));
    const [d, n] = (prev[1] ?? "").split(":");
    return { device, shuffles: d === today ? Number(n) || 0 : 0 };
  };

  const { device, shuffles } = ensure(items);
  if (ready && items[0] !== device) {
    // First open on this device: persist the new seed (deferred so it doesn't run during render).
    queueMicrotask(() =>
      set((prev) => (prev[0] && /^\d+$/.test(prev[0]) ? prev : [device, `${today}:0`])),
    );
  }

  return {
    ready,
    seed: Number(device) + shuffles * 7919,
    shuffles,
    shuffle: () =>
      set((prev) => {
        const cur = ensure(prev);
        return [cur.device, `${today}:${cur.shuffles + 1}`];
      }),
  };
}
