import { prisma } from "@/lib/prisma";
import { HttpError, parseBody, requireUser, route, searchParam } from "@/lib/api";
import { isDayKey } from "@/lib/dates";
import { taskCreate } from "@/lib/validators";
import { ensureDay } from "@/lib/services/tasks";

// GET /api/tasks?date=YYYY-MM-DD  → Tagescheckliste (inkl. fälliger Wiederholungen)
export const GET = route(async (req) => {
  const user = await requireUser();
  const date = searchParam(req, "date");
  if (!isDayKey(date)) throw new HttpError(400, "Parameter 'date' fehlt");
  await ensureDay(user.id, date);
  return prisma.task.findMany({
    where: { userId: user.id, date },
    orderBy: [{ completed: "asc" }, { sortOrder: "asc" }, { dueTime: "asc" }, { createdAt: "asc" }],
    include: { recurringTask: { select: { frequency: true } }, habit: { select: { name: true, icon: true } } },
  });
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const data = await parseBody(req, taskCreate);
  const max = await prisma.task.aggregate({ where: { userId: user.id, date: data.date }, _max: { sortOrder: true } });
  return prisma.task.create({
    data: { ...data, dueTime: data.dueTime ?? null, userId: user.id, sortOrder: (max._max.sortOrder ?? 0) + 1 },
  });
});
