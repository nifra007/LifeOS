import { HttpError, requireUser, route, searchParam } from "@/lib/api";
import { isDayKey, todayKey } from "@/lib/dates";
import { analytics } from "@/lib/services/analytics";

export const GET = route(async (req) => {
  const user = await requireUser();
  const days = Number(searchParam(req, "days") ?? 30);
  if (![7, 30, 90, 365].includes(days)) throw new HttpError(400, "days ∈ {7, 30, 90, 365}");
  const to = searchParam(req, "to") ?? todayKey(user.timezone);
  if (!isDayKey(to)) throw new HttpError(400, "Ungültiges Datum");
  return analytics(user.id, to, days);
});
