import OpenAI from "openai";
import { HttpError, requireUser, route, searchParam } from "@/lib/api";
import { todayKey } from "@/lib/dates";
import { generateYearSummary, MissingApiKeyError, yearReview } from "@/lib/services/year";

export const maxDuration = 300;

// Ohne ?year das aktuelle Jahr in der Zeitzone des Nutzers (der Server läuft in UTC).
function parseYear(v: string | null, timeZone: string) {
  const year = Number(v ?? todayKey(timeZone).slice(0, 4));
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new HttpError(400, "Ungültiges Jahr");
  return year;
}

export const GET = route(async (req) => {
  const user = await requireUser();
  return yearReview(user.id, parseYear(searchParam(req, "year"), user.timezone));
});

// POST ?year=… → KI-Zusammenfassung erzeugen (OpenAI)
export const POST = route(async (req) => {
  const user = await requireUser();
  const year = parseYear(searchParam(req, "year"), user.timezone);
  try {
    const s = await generateYearSummary(user.id, year);
    return { content: s.content, createdAt: s.createdAt, model: s.model };
  } catch (err) {
    if (err instanceof MissingApiKeyError) throw new HttpError(503, "Kein OpenAI API-Key konfiguriert (OPENAI_API_KEY).");
    if (err instanceof OpenAI.AuthenticationError)
      throw new HttpError(503, "Kein gültiger OpenAI API-Key konfiguriert (OPENAI_API_KEY).");
    if (err instanceof OpenAI.RateLimitError) throw new HttpError(429, "KI-Rate-Limit erreicht – bitte später erneut versuchen.");
    if (err instanceof OpenAI.NotFoundError) throw new HttpError(502, "Das KI-Modell wurde nicht gefunden – OPENAI_MODEL prüfen.");
    if (err instanceof OpenAI.APIError) throw new HttpError(502, `KI-Fehler (${err.status ?? "?"})`);
    if (err instanceof Error && !(err instanceof HttpError)) throw new HttpError(400, err.message);
    throw err;
  }
});
