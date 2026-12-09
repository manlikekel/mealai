import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { applyDiets } from "@/lib/diet";
import { recipes } from "@/lib/recipes";

const input = z.object({
  pantry: z.array(z.string().max(60)).min(1).max(60),
  meal: z.enum(["breakfast", "lunch", "dinner", "snack"]),
  note: z.string().max(300).optional(),
  diet: z.array(z.string().max(30)).max(10).optional(),
});

export type ChefPick = { slug: string; title: string; reason: string; swaps: string[] };
export type ChefResult = { intro: string; picks: ChefPick[] };

/**
 * "Ask the chef": an AI pick from the cookbook, using what's in the user's kitchen
 * and the time of day. Runs on the server through Lovable's AI gateway.
 */
export const askChef = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => input.parse(data))
  .handler(async ({ data }): Promise<ChefResult> => {
    const { generateChatCompletion } = await import("@lovable.dev/ai-gateway");

    const pool = applyDiets(recipes, data.diet ?? []);
    const catalogue = (pool.length ? pool : recipes)
      .map(
        (r) =>
          `${r.slug} | ${r.title} | ${r.mealTimes.join("/")} | ${r.prepMinutes + r.cookMinutes}min | ${r.keyIngredients.join(", ")}`,
      )
      .join("\n");

    const system =
      "You are a warm Nigerian home-cooking chef. Choose only from the recipe catalogue given. " +
      "Pick 3 recipes that best fit the ingredients the cook has and the meal time. " +
      "Prefer dishes needing the fewest missing ingredients; suggest realistic Nigerian swaps for missing ones. " +
      'Reply with JSON only: {"intro": string (one friendly sentence), "picks": [{"slug": string, "reason": string (max 25 words), "swaps": string[] (max 3)}]}';

    const user =
      `Meal time: ${data.meal}\nIngredients at home: ${data.pantry.join(", ")}\n` +
      (data.note ? `Cook's note: ${data.note}\n` : "") +
      `\nCatalogue (slug | title | meal times | total time | key ingredients):\n${catalogue}`;

    const res = await generateChatCompletion({
      model: "google/gemini-3.8-flash",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    } as never);

    const text = extractText(res);
    const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as {
      intro?: string;
      picks?: { slug?: string; reason?: string; swaps?: string[] }[];
    };

    const picks: ChefPick[] = (json.picks ?? [])
      .map((p) => {
        const r = recipes.find((x) => x.slug === p.slug);
        return r
          ? {
              slug: r.slug,
              title: r.title,
              reason: String(p.reason ?? ""),
              swaps: (p.swaps ?? []).map(String).slice(0, 3),
            }
          : null;
      })
      .filter((p): p is ChefPick => p !== null)
      .slice(0, 3);

    if (picks.length === 0) throw new Error("The chef couldn't find a match this time.");
    return { intro: String(json.intro ?? "Here's what I'd cook with what you have."), picks };
  });

function extractText(res: unknown): string {
  const content = (res as { choices?: { message?: { content?: unknown } }[] })?.choices?.[0]
    ?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content))
    return content.map((c) => (typeof c === "string" ? c : (c?.text ?? ""))).join("");
  throw new Error("Empty reply from the chef.");
}
