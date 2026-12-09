import { prisma } from "@/lib/prisma";
import { HttpError, parseBody, requireUser, route, searchParam } from "@/lib/api";
import { eventCreate } from "@/lib/validators";

// GET /api/events?start=ISO&end=ISO → alle Termine, die im Bereich (ggf. als Wiederholung) liegen können.
// Die Expansion der Wiederholungen erfolgt im Browser in lokaler Zeit (DST-sicher).
export const GET = route(async (req) => {
  const user = await requireUser();
  const start = new Date(searchParam(req, "start") ?? "");
  const end = new Date(searchParam(req, "end") ?? "");
  if (isNaN(start.getTime()) || isNaN(end.getTime())) throw new HttpError(400, "start/end fehlen");
  return prisma.calendarEvent.findMany({
    where: {
      userId: user.id,
      start: { lt: end },
      OR: [
        { recurrence: "NONE", end: { gt: start } },
        { recurrence: { not: "NONE" }, OR: [{ recurrenceEnd: null }, { recurrenceEnd: { gte: start } }] },
      ],
    },
    orderBy: { start: "asc" },
  });
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const data = await parseBody(req, eventCreate);
  return prisma.calendarEvent.create({ data: { ...data, userId: user.id } });
});
