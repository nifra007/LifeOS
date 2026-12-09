import { HttpError, requireUser, route, searchParam } from "@/lib/api";
import { isDayKey } from "@/lib/dates";
import { completionStats } from "@/lib/services/tasks";

export const GET = route(async (req) => {
  const user = await requireUser();
  const date = searchParam(req, "date");
  if (!isDayKey(date)) throw new HttpError(400, "Parameter 'date' fehlt");
  return completionStats(user.id, date);
});
