import { prisma } from "@/lib/prisma";
import { HttpError, parseBody, requireUser, route, searchParam } from "@/lib/api";
import { isDayKey, todayKey } from "@/lib/dates";
import { habitCreate } from "@/lib/validators";
import { habitsWithStreaks } from "@/lib/services/habits";

export const GET = route(async (req) => {
  const user = await requireUser();
  const date = searchParam(req, "date") ?? todayKey(user.timezone);
  if (!isDayKey(date)) throw new HttpError(400, "Ungültiges Datum");
  return habitsWithStreaks(user.id, date);
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const data = await parseBody(req, habitCreate);
  const count = await prisma.habit.count({ where: { userId: user.id } });
  return prisma.habit.create({ data: { ...data, userId: user.id, sortOrder: count } });
});
