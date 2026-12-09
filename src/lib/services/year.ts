import OpenAI from "openai";
import { prisma } from "@/lib/prisma";
import { dailySeries, summarize } from "./analytics";

const STOPWORDS = new Set(
  `und oder aber dann denn dass die der das den dem des ein eine einer eines einem einen ich mich mir mein meine wir uns
  du er sie es ihr zu zum zur im in am an auf aus bei mit nach von vor für über unter um bis ohne nicht noch auch nur
  sehr viel mehr wie was wer wo so als ist war hat habe hatte bin sind wurde werden wird kann konnte heute gestern
  morgen etwas ganz gut neue neuen dann danach schon wieder einen einer dieser diese dieses the and of to a in for on
  with at is was it my i me we our by from`.split(/\s+/),
);

function topTerms(texts: (string | null)[], limit = 15) {
  const counts = new Map<string, number>();
  for (const t of texts) {
    if (!t) continue;
    // Pro Tag jedes Wort nur einmal zählen → "an wie vielen Tagen"
    const seen = new Set<string>();
    for (const raw of t.toLowerCase().split(/[^\p{L}\p{N}-]+/u)) {
      const w = raw.replace(/^-+|-+$/g, "");
      if (w.length < 3 || STOPWORDS.has(w) || /^\d+$/.test(w) || seen.has(w)) continue;
      seen.add(w);
      counts.set(w, (counts.get(w) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([term, count]) => ({ term, count }));
}

export async function yearReview(userId: string, year: number) {
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const [reviews, series, topTasks, goals, summary] = await Promise.all([
    prisma.dailyReview.findMany({ where: { userId, date: { gte: from, lte: to } }, orderBy: { date: "asc" } }),
    dailySeries(userId, from, to),
    prisma.task.groupBy({
      by: ["title"],
      where: { userId, completed: true, date: { gte: from, lte: to } },
      _count: { _all: true },
      orderBy: { _count: { title: "desc" } },
      take: 12,
    }),
    prisma.goal.findMany({ where: { userId, level: "YEAR" }, orderBy: { progress: "desc" } }),
    prisma.yearSummary.findUnique({ where: { userId_year: { userId, year } } }),
  ]);

  const scored = reviews
    .map((r) => {
      const vals = [r.mood, r.energy, r.productivity].filter((v): v is number => v != null);
      return { date: r.date, score: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null, r };
    })
    .filter((x): x is typeof x & { score: number } => x.score != null);
  const byScore = [...scored].sort((a, b) => b.score - a.score);
  const dayCard = (x: (typeof scored)[number]) => ({
    date: x.date,
    score: Math.round(x.score * 10) / 10,
    mood: x.r.mood,
    energy: x.r.energy,
    productivity: x.r.productivity,
    note: x.r.activities?.slice(0, 160) ?? null,
  });

  const highlights = (field: "learning" | "thoughts") =>
    reviews
      .filter((r) => r[field] && r[field]!.trim().length > 0)
      // gleiche Einträge nur einmal zeigen (früheste Erwähnung)
      .filter((r, i, all) => all.findIndex((x) => x[field]!.trim() === r[field]!.trim()) === i)
      .sort((a, b) => b[field]!.length - a[field]!.length)
      .slice(0, 12)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((r) => ({ date: r.date, text: r[field]! }));

  // Monatsdurchschnitte für das Jahres-Chart
  const months = Array.from({ length: 12 }, (_, i) => {
    const key = `${year}-${String(i + 1).padStart(2, "0")}`;
    const s = summarize(series.filter((p) => p.date.startsWith(key)));
    return { month: i + 1, ...s };
  });

  return {
    year,
    summary: summarize(series),
    reviewCount: reviews.length,
    months,
    topActivities: topTerms(reviews.map((r) => r.activities)),
    topTasks: topTasks.map((t) => ({ title: t.title, count: t._count._all })),
    bestDays: byScore.slice(0, 5).map(dayCard),
    worstDays: byScore.slice(-5).reverse().map(dayCard),
    learningHighlights: highlights("learning"),
    insights: highlights("thoughts"),
    yearGoals: goals.map((g) => ({ id: g.id, title: g.title, progress: g.progress, status: g.status })),
    ai: summary ? { content: summary.content, createdAt: summary.createdAt, model: summary.model } : null,
  };
}

// Über OPENAI_MODEL austauschbar, z. B. "gpt-6.2-sol" für geringere Kosten.
const DEFAULT_MODEL = "gpt-6.2-astra";

/** Fehlt der Key, gibt es eine klare Meldung statt eines SDK-Fehlers. */
export class MissingApiKeyError extends Error {}

const SYSTEM_PROMPT = `Du bist ein nachdenklicher, ehrlicher Performance-Coach. Du analysierst das persönliche Tagebuch
(Tagesreviews) eines Menschen über ein Jahr. Der Nutzer orientiert sich stark an Ray Dalios "Principles"
(Realität akzeptieren, Pain + Reflection = Progress, 5-Schritte-Prozess, radikale Offenheit).

Schreibe auf Deutsch in Markdown mit genau diesen drei Überschriften (##):
## Was lief dieses Jahr gut?
## Wo bestehen Verbesserungspotenziale?
## Welche Muster fallen auf?

Regeln:
- Belege Aussagen mit konkreten Beobachtungen aus den Daten (Zeiträume, Werte, wiederkehrende Themen).
- Muster: Zusammenhänge zwischen Schlaf, Energie, Stimmung, Produktivität, Ernährung, Symptomen und Aktivitäten.
- Sei direkt und konstruktiv, ohne zu moralisieren. Keine medizinischen Diagnosen – bei auffälligen
  Gesundheitsmustern höchstens eine Abklärung empfehlen.
- Schließe mit 3 konkreten, umsetzbaren Vorsätzen für das nächste Jahr (als kurze Liste unter der dritten Überschrift).
- Insgesamt etwa 400–700 Wörter.`;

export async function generateYearSummary(userId: string, year: number) {
  const data = await yearReview(userId, year);
  const reviews = await prisma.dailyReview.findMany({
    where: { userId, date: { gte: `${year}-01-01`, lte: `${year}-12-31` } },
    orderBy: { date: "asc" },
  });
  if (reviews.length === 0) {
    throw new Error("Für dieses Jahr gibt es noch keine Tagesreviews.");
  }

  const fmt = (v: number | null | undefined) => (v == null ? "–" : String(v));
  const lines = reviews.map((r) =>
    [
      r.date,
      `Energie ${fmt(r.energy)} · Stimmung ${fmt(r.mood)} · Produktivität ${fmt(r.productivity)} · Schlaf ${fmt(r.sleepQuality)}`,
      r.activities && `Aktivitäten: ${r.activities}`,
      r.nutrition && `Ernährung: ${r.nutrition}`,
      r.learning && `Gelernt: ${r.learning}`,
      r.thoughts && `Gedanken: ${r.thoughts}`,
      r.symptoms.length > 0 && `Symptome: ${r.symptoms.join(", ")}`,
      r.symptomsNotes && `Symptom-Notizen: ${r.symptomsNotes}`,
    ]
      .filter(Boolean)
      .join(" | "),
  );

  const stats = {
    durchschnitt: data.summary,
    checklistenQuote: data.summary.completion,
    monatsverlauf: data.months.map((m) => ({ monat: m.month, stimmung: m.mood, energie: m.energy, schlaf: m.sleepQuality, quote: m.completion })),
    häufigsteErledigteAufgaben: data.topTasks,
    jahresziele: data.yearGoals,
  };

  if (!process.env.OPENAI_API_KEY) throw new MissingApiKeyError();

  const client = new OpenAI();
  const response = await client.responses.create({
    model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
    // Reasoning-Modelle verbrauchen einen Teil davon fürs Nachdenken.
    max_output_tokens: 16000,
    instructions: SYSTEM_PROMPT,
    input: `Jahr: ${year}\n\nKennzahlen (JSON):\n${JSON.stringify(stats, null, 1)}\n\nTagesreviews (${reviews.length} Tage):\n${lines.join("\n")}`,
  });

  const refused = response.output.some(
    (item) => item.type === "message" && item.content.some((c) => c.type === "refusal"),
  );
  if (refused || response.incomplete_details?.reason === "content_filter") {
    throw new Error("Die KI konnte für diese Daten keine Zusammenfassung erstellen.");
  }
  if (response.incomplete_details?.reason === "max_output_tokens") {
    throw new Error("Die Antwort der KI wurde abgeschnitten – bitte erneut versuchen.");
  }
  const content = response.output_text.trim();
  if (!content) throw new Error("Leere Antwort der KI.");

  return prisma.yearSummary.upsert({
    where: { userId_year: { userId, year } },
    create: { userId, year, content, model: response.model },
    update: { content, model: response.model, createdAt: new Date() },
  });
}
