import { HttpError, requireUser, route, searchParam } from "@/lib/api";
import { toHttpError } from "@/lib/ai";
import { todayKey } from "@/lib/dates";
import { generateYearSummary, yearReview } from "@/lib/services/year";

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
    throw toHttpError(err);
  }
});
