import type { Recipe } from "@/lib/recipes";

export type Prep = {
  slug: string;
  title: string;
  text: string;
  kind: "defrost" | "soak" | "marinate" | "ferment";
};

const FROZEN = [
  { re: /\b(chicken|hen|turkey|gizzards?)\b/, label: "chicken" },
  { re: /\b(goat( meat)?)\b/, label: "goat meat" },
  { re: /\b(beef|cow foot|cow leg|tripe|shaki|oxtail|assorted meat)\b/, label: "beef" },
  { re: /\b(catfish|mackerel|titus|fish)\b(?! sauce)/, label: "fish" },
];

/** Night-before prep a cook should do for a dish, read from the recipe's own text. */
export function prepFor(r: Recipe): Prep[] {
  const all = [...r.ingredients, ...r.beforeYouCook, ...r.directions].join(" \n ").toLowerCase();
  const out: Prep[] = [];
  const meats = FROZEN.filter((f) =>
    r.ingredients.some(
      (l) =>
        f.re.test(l.toLowerCase()) &&
        !/stock ?fish|dried fish|dry fish|smoked|crayfish|corned|tinned|canned|sardine/.test(
          l.toLowerCase(),
        ),
    ),
  );
  if (meats.length)
    out.push({
      slug: r.slug,
      title: r.title,
      kind: "defrost",
      text: `Move the ${meats
        .map((m) => m.label)
        .filter((v, i, a) => a.indexOf(v) === i)
        .join(" and ")} from the freezer to the fridge tonight`,
    });
  const soak = all.match(/soak(?:ed|ing)? (?:the )?([a-z ]{3,30}?)(?: in| overnight| for|\.|,)/);
  const what = soak?.[1]?.trim() ?? "";
  if (
    soak &&
    !/^(these|them|it|this|that|those|in)\b/.test(what) &&
    /overnight|hours|stockfish|beans|ponmo|dried|dry fish|ofada|bitter ?leaf|sticks/.test(all)
  )
    out.push({ slug: r.slug, title: r.title, kind: "soak", text: `Soak the ${what} tonight` });
  if (/marinat/.test(all))
    out.push({
      slug: r.slug,
      title: r.title,
      kind: "marinate",
      text: "Marinate the meat tonight for the best flavour",
    });
  if (/\b(ferment|leave (it )?overnight|rise overnight)\b/.test(all))
    out.push({
      slug: r.slug,
      title: r.title,
      kind: "ferment",
      text: "Start the overnight step tonight (see the recipe)",
    });
  return out;
}

const pad = (n: number) => String(n).padStart(2, "0");
const icsDate = (d: Date) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

/**
 * A calendar file with an alarm, so the phone's own calendar reminds the cook even when
 * the app is closed — no server or account needed.
 */
export function reminderIcs(preps: Prep[], at: Date): string {
  const stamp = icsDate(new Date());
  const end = new Date(at.getTime() + 15 * 60000);
  const body = preps.map((p) => `• ${p.text} (${p.title})`).join("\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ChopWell//Cookbook//EN",
    "BEGIN:VEVENT",
    `UID:${stamp}-${Math.random().toString(36).slice(2)}@obe`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${icsDate(at)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${esc("Kitchen prep for tomorrow")}`,
    `DESCRIPTION:${esc(body)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:PT0M",
    `DESCRIPTION:${esc("Kitchen prep for tomorrow")}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadIcs(ics: string, name = "chopwell-prep-reminder.ics") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
