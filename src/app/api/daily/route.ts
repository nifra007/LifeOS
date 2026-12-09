import { z } from "zod";
import { HttpError, parseBody, requireUser, route, searchParam } from "@/lib/api";
import { isDayKey } from "@/lib/dates";
import { dayKeySchema } from "@/lib/validators";
import { getDailySelection, markMorningSeen } from "@/lib/services/daily";

// GET /api/daily?date=… → Prinzip & Zitat des Tages, ob Morgen-Modal gezeigt werden soll
export const GET = route(async (req) => {
  const user = await requireUser();
  const date = searchParam(req, "date");
  if (!isDayKey(date)) throw new HttpError(400, "Parameter 'date' fehlt");
  return getDailySelection(user.id, date);
});

const action = z.object({ date: dayKeySchema, action: z.enum(["seen", "reroll-principle", "reroll-quote"]) });

export const POST = route(async (req) => {
  const user = await requireUser();
  const { date, action: a } = await parseBody(req, action);
  if (a === "seen") {
    await markMorningSeen(user.id, date);
    return { ok: true };
  }
  return getDailySelection(user.id, date, { reroll: a === "reroll-principle" ? "principle" : "quote" });
});
