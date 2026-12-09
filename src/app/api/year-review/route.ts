import Anthropic from "@anthropic-ai/sdk";
import { HttpError, requireUser, route, searchParam } from "@/lib/api";
import { generateYearSummary, yearReview } from "@/lib/services/year";

export const maxDuration = 300;

function parseYear(v: string | null) {
  const year = Number(v ?? new Date().getFullYear());
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new HttpError(400, "Ungültiges Jahr");
  return year;
}

export const GET = route(async (req) => {
  const user = await requireUser();
  return yearReview(user.id, parseYear(searchParam(req, "year")));
});

// POST ?year=… → KI-Zusammenfassung erzeugen (Claude)
export const POST = route(async (req) => {
  const user = await requireUser();
  const year = parseYear(searchParam(req, "year"));
  try {
    const s = await generateYearSummary(user.id, year);
    return { content: s.content, createdAt: s.createdAt, model: s.model };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError)
      throw new HttpError(503, "Kein gültiger Anthropic API-Key konfiguriert (ANTHROPIC_API_KEY).");
    if (err instanceof Anthropic.RateLimitError) throw new HttpError(429, "KI-Rate-Limit erreicht – bitte später erneut versuchen.");
    if (err instanceof Anthropic.APIError) throw new HttpError(502, `KI-Fehler (${err.status ?? "?"})`);
    if (err instanceof Error && !(err instanceof HttpError) && /api key|authentication method/i.test(err.message))
      throw new HttpError(503, "Kein Anthropic API-Key konfiguriert (ANTHROPIC_API_KEY).");
    if (err instanceof Error && !(err instanceof HttpError)) throw new HttpError(400, err.message);
    throw err;
  }
});
