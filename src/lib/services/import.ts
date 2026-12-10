import type OpenAI from "openai";
import { prisma } from "@/lib/prisma";
import { aiModel, openai, responseText } from "@/lib/ai";
import { todayKey } from "@/lib/dates";
import { PRINCIPLE_CATEGORIES } from "@/lib/constants";
import { importDay, informationCreate, principleCreate, quoteCreate, type ImportApply, type ImportDay } from "@/lib/validators";
import type { ImportDraft } from "@/lib/types";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // PDF + Bilder zusammen; Vercel erlaubt max. 4,5 MB pro Request
export const MAX_TEXT_CHARS = 100_000;
export const MAX_IMAGES = 10;
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export interface ImportAttachment {
  name: string;
  mime: string;
  base64: string;
}

// ───────────────────────────── Antwortformat der KI ─────────────────────────────
// Strict Structured Outputs: jedes Feld ist Pflicht, "leer" wird als null bzw. [] geliefert.
// Wertebereiche prüfen wir danach selbst mit Zod.

const str = { type: "string" } as const;
const nullStr = { type: ["string", "null"] } as const;
const nullNum = { type: ["number", "null"] } as const;
const nullInt = { type: ["integer", "null"] } as const;
const strArr = { type: "array", items: str } as const;
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

const SCHEMA = obj({
  principles: { type: "array", items: obj({ title: str, description: str, category: str, source: nullStr, tags: strArr }) },
  quotes: { type: "array", items: obj({ text: str, author: nullStr, source: nullStr, tags: strArr }) },
  informations: { type: "array", items: obj({ topic: str, title: str, content: str, source: nullStr, tags: strArr }) },
  days: {
    type: "array",
    items: obj({
      date: { type: "string", description: "YYYY-MM-DD" },
      energy: nullInt,
      mood: nullInt,
      productivity: nullInt,
      sleepQuality: nullInt,
      sleepNotes: nullStr,
      activities: nullStr,
      nutrition: nullStr,
      learning: nullStr,
      thoughts: nullStr,
      symptoms: strArr,
      symptomsNotes: nullStr,
      water: nullNum,
      steps: nullInt,
      weight: nullNum,
      bodyFat: nullNum,
      restingHr: nullInt,
    }),
  },
  notes: { type: ["string", "null"], description: "Kurze Hinweise an den Nutzer: Unklarheiten, Annahmen, Nicht-Zuordenbares" },
});

function systemPrompt(today: string, weekday: string, categories: string[], topics: string[]) {
  return `Du bist der Import-Assistent von "Life OS", einem persönlichen Life-Management-System.
Du bekommst Text, ein PDF und/oder Bilder (z. B. Screenshots) des Nutzers und sortierst den Inhalt in diese Bereiche:

1. principles – Lebens- und Arbeitsprinzipien (Handlungsregeln, Grundsätze, z. B. von Ray Dalio).
   title = kurzer prägnanter Satz, description = Erklärung/Kontext.
   category: eine von ${categories.join(", ")}; nur wenn nichts passt, eine neue kurze Kategorie.
2. quotes – wörtliche Zitate mit Autor (falls bekannt). Kein Prinzip, sondern ein Ausspruch.
3. days – Performance-Tracking pro Tag (Abend-Review):
   energy, mood, productivity, sleepQuality: ganze Zahlen 1–10. Andere Skalen umrechnen
   (z. B. 4/5 → 8). Nur setzen, wenn der Nutzer eine Bewertung nennt oder sie eindeutig ist.
   sleepNotes: alles zum Schlaf (Dauer, Einschlafen, Aufwachen, Träume, Umstände).
   activities, nutrition (was gegessen wurde), learning (was gelernt wurde), thoughts (Erkenntnisse).
   symptoms: kurze Begriffe wie "Kopfschmerzen", "Müdigkeit"; Details in symptomsNotes.
   water in Litern, steps, weight in kg, bodyFat in %, restingHr in bpm.
   Werte, die in einem Zahlenfeld stehen, nicht zusätzlich in Textfeldern wiederholen.
4. informations – Wissen, das weder Prinzip noch Zitat noch Tagesdaten ist (z. B. Fakten zu
   Ernährung, Training, Gesundheit, Finanzen). topic = Themengruppe, bevorzugt eine vorhandene:
   ${topics.length ? topics.join(", ") : "(noch keine)"}; sonst ein neues kurzes Thema wie "Ernährung".
   title = kurze Überschrift, content = die Information vollständig, gerne als Markdown-Liste.

Regeln:
- Heute ist ${weekday}, ${today}. Relative Angaben ("gestern", "letzten Montag") in YYYY-MM-DD umrechnen.
  Ein Tagesbericht ohne Datum im freien Text gilt für heute. Im PDF oder Bild ohne erkennbares Datum keine days
  anlegen, sondern in notes erwähnen.
- Screenshots (z. B. Social-Media-Posts, Fotos von Buchseiten): nur den eigentlichen Inhalt auswerten, Bedienelemente,
  Likes, Hashtags und Hinweise wie "Übersetzung anzeigen" ignorieren. Text in Grafiken des Posts gehört dazu.
  Der Verfasser eines Posts ist Autor bzw. source (z. B. "Ray Dalio, LinkedIn").
- Pro Datum höchstens ein Eintrag in days. Felder ohne Angabe sind null bzw. [].
- Nichts erfinden, nichts weglassen. Lieber eine Information mehr als eine verlorene.
- Schreibe auf Deutsch; Zitate im Original belassen. Fremdsprachige Prinzipien/Infos ins Deutsche übersetzen.
- notes: nur wenn etwas unklar war oder nicht zugeordnet werden konnte, sonst null.`;
}

// ───────────────────────────── Analyse ─────────────────────────────

interface AiResult {
  principles: unknown[];
  quotes: unknown[];
  informations: unknown[];
  days: Record<string, unknown>[];
  notes: string | null;
}

const RANGES: Record<string, [number, number, boolean]> = {
  energy: [1, 10, true],
  mood: [1, 10, true],
  productivity: [1, 10, true],
  sleepQuality: [1, 10, true],
  water: [0, 20, false],
  steps: [0, 200_000, true],
  weight: [20, 400, false],
  bodyFat: [1, 80, false],
  restingHr: [20, 220, true],
};

/** Unplausible Zahlen werden verworfen statt den ganzen Tag abzulehnen. */
function cleanDay(raw: Record<string, unknown>) {
  const day: Record<string, unknown> = { ...raw };
  for (const [k, [min, max, int]] of Object.entries(RANGES)) {
    let v = day[k];
    if (typeof v !== "number" || Number.isNaN(v)) v = null;
    else if (int) v = Math.round(v);
    day[k] = v != null && (v as number) >= min && (v as number) <= max ? v : null;
  }
  return day;
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

export async function analyzeImport(
  user: { id: string; timezone: string },
  input: { text: string; pdf?: ImportAttachment; images?: ImportAttachment[] },
): Promise<ImportDraft> {
  const [existingPrinciples, existingQuotes, existingInfos] = await Promise.all([
    prisma.principle.findMany({ where: { userId: user.id }, select: { title: true, category: true } }),
    prisma.quote.findMany({ where: { userId: user.id }, select: { text: true } }),
    prisma.information.findMany({ where: { userId: user.id }, select: { title: true, topic: true } }),
  ]);
  const categories = Array.from(new Set([...PRINCIPLE_CATEGORIES, ...existingPrinciples.map((p) => p.category)]));
  const topics = Array.from(new Set(existingInfos.map((i) => i.topic)));
  const today = todayKey(user.timezone);
  const weekday = new Intl.DateTimeFormat("de-DE", { weekday: "long", timeZone: "UTC" }).format(new Date(`${today}T12:00:00Z`));

  const content: OpenAI.Responses.ResponseInputContent[] = [];
  if (input.pdf) {
    content.push({ type: "input_file", filename: input.pdf.name, file_data: `data:application/pdf;base64,${input.pdf.base64}` });
  }
  for (const img of input.images ?? []) {
    content.push({ type: "input_image", detail: "high", image_url: `data:${img.mime};base64,${img.base64}` });
  }
  content.push({ type: "input_text", text: input.text.trim() || "Bitte den Inhalt der Anhänge importieren." });

  const response = await openai().responses.create({
    model: aiModel(),
    max_output_tokens: 32000,
    instructions: systemPrompt(today, weekday, categories, topics),
    input: [{ role: "user", content }],
    text: { format: { type: "json_schema", name: "life_os_import", strict: true, schema: SCHEMA } },
  });
  const result = JSON.parse(responseText(response)) as AiResult;

  // Mit denselben Regeln wie beim Speichern prüfen; Ungültiges zählt als übersprungen.
  let skipped = 0;
  const keep = <T>(r: { success: true; data: T } | { success: false }): T[] => {
    if (r.success) return [r.data];
    skipped++;
    return [];
  };
  const principleTitles = new Set(existingPrinciples.map((p) => norm(p.title)));
  const quoteTexts = new Set(existingQuotes.map((q) => norm(q.text)));
  const infoKeys = new Set(existingInfos.map((i) => `${norm(i.topic)}|${norm(i.title)}`));

  const principles = result.principles
    .flatMap((p) => keep(principleCreate.safeParse(p)))
    .map((p) => ({ ...p, duplicate: principleTitles.has(norm(p.title)) }));
  const quotes = result.quotes
    .flatMap((q) => keep(quoteCreate.safeParse(q)))
    .map((q) => ({ ...q, duplicate: quoteTexts.has(norm(q.text)) }));
  const informations = result.informations
    .flatMap((i) => keep(informationCreate.safeParse(i)))
    .map((i) => ({ ...i, duplicate: infoKeys.has(`${norm(i.topic)}|${norm(i.title)}`) }));

  const parsedDays = result.days.flatMap((d) => keep(importDay.safeParse(cleanDay(d))));
  const dates = parsedDays.map((d) => d.date);
  const [reviewDates, metricDates] = await Promise.all([
    prisma.dailyReview.findMany({ where: { userId: user.id, date: { in: dates } }, select: { date: true } }),
    prisma.dailyMetric.findMany({ where: { userId: user.id, date: { in: dates } }, select: { date: true } }),
  ]);
  const existingDates = new Set([...reviewDates, ...metricDates].map((r) => r.date));
  const days = parsedDays
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({ ...d, existing: existingDates.has(d.date) }));

  return { principles, quotes, informations, days, notes: result.notes?.trim() || null, skipped, model: response.model };
}

// ───────────────────────────── Speichern ─────────────────────────────

const REVIEW_TEXT = ["sleepNotes", "activities", "nutrition", "learning", "thoughts", "symptomsNotes"] as const;
const REVIEW_SCORES = ["energy", "mood", "productivity", "sleepQuality"] as const;
const METRICS = ["water", "steps", "weight", "bodyFat", "restingHr"] as const;

/** Text an vorhandenen Text anhängen, statt ihn zu überschreiben. */
function appendText(existing: string | null | undefined, next: string | null | undefined) {
  if (!next) return undefined;
  if (!existing) return next;
  if (existing.includes(next)) return undefined;
  return `${existing}\n\n${next}`;
}

export async function applyImport(userId: string, data: ImportApply) {
  const reviews = await prisma.dailyReview.findMany({ where: { userId, date: { in: data.days.map((d) => d.date) } } });
  const reviewBy = new Map(reviews.map((r) => [r.date, r]));

  const dayOps = data.days.flatMap((d: ImportDay) => {
    const ops = [];
    const old = reviewBy.get(d.date);
    const review: Record<string, unknown> = {};
    // Neue Bewertungen ersetzen alte, Texte werden ergänzt, Symptome zusammengeführt.
    for (const k of REVIEW_SCORES) if (d[k] != null) review[k] = d[k];
    for (const k of REVIEW_TEXT) {
      const v = appendText(old?.[k], d[k]);
      if (v !== undefined) review[k] = v;
    }
    const symptoms = Array.from(new Set([...(old?.symptoms ?? []), ...d.symptoms]));
    if (symptoms.length !== (old?.symptoms.length ?? 0)) review.symptoms = symptoms;
    if (Object.keys(review).length > 0) {
      ops.push(
        prisma.dailyReview.upsert({
          where: { userId_date: { userId, date: d.date } },
          create: { userId, date: d.date, symptoms: [], ...review },
          update: review,
        }),
      );
    }

    const metric: Record<string, unknown> = {};
    for (const k of METRICS) if (d[k] != null) metric[k] = d[k];
    if (Object.keys(metric).length > 0) {
      ops.push(
        prisma.dailyMetric.upsert({
          where: { userId_date: { userId, date: d.date } },
          create: { userId, date: d.date, ...metric },
          update: metric,
        }),
      );
    }
    return ops;
  });

  await prisma.$transaction([
    prisma.principle.createMany({ data: data.principles.map((p) => ({ ...p, userId })) }),
    prisma.quote.createMany({ data: data.quotes.map((q) => ({ ...q, userId })) }),
    prisma.information.createMany({ data: data.informations.map((i) => ({ ...i, userId })) }),
    ...dayOps,
  ]);

  return {
    principles: data.principles.length,
    quotes: data.quotes.length,
    informations: data.informations.length,
    days: data.days.length,
  };
}
