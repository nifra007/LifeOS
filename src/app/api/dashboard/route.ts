import { prisma } from "@/lib/prisma";
import { HttpError, requireUser, route, searchParam } from "@/lib/api";
import { addDays, isDayKey } from "@/lib/dates";
import { completionStats, ensureDay } from "@/lib/services/tasks";
import { habitsWithStreaks } from "@/lib/services/habits";
import { dailySeries } from "@/lib/services/analytics";

// Aggregierter Endpunkt für die Startseite (ein Request statt sieben).
export const GET = route(async (req) => {
  const user = await requireUser();
  const date = searchParam(req, "date");
  if (!isDayKey(date)) throw new HttpError(400, "Parameter 'date' fehlt");
  await ensureDay(user.id, date);

  const [tasks, stats, habits, series, goals, review, metric] = await Promise.all([
    prisma.task.findMany({
      where: { userId: user.id, date },
      orderBy: [{ completed: "asc" }, { sortOrder: "asc" }, { dueTime: "asc" }],
    }),
    completionStats(user.id, date),
    habitsWithStreaks(user.id, date, 7),
    dailySeries(user.id, addDays(date, -13), date),
    prisma.goal.findMany({
      where: { userId: user.id, status: { in: ["NOT_STARTED", "IN_PROGRESS"] } },
      orderBy: [{ targetDate: "asc" }],
      take: 6,
    }),
    prisma.dailyReview.findUnique({ where: { userId_date: { userId: user.id, date } }, select: { id: true } }),
    prisma.dailyMetric.findUnique({ where: { userId_date: { userId: user.id, date } } }),
  ]);
  return { date, tasks, stats, habits, series, goals, hasReview: !!review, metric, name: user.name };
});
