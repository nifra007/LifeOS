import { prisma } from "@/lib/prisma";
import { assertFound, parseBody, requireUser, route, type IdCtx } from "@/lib/api";
import { habitToggle } from "@/lib/validators";

// POST { date, done? } → Gewohnheit für einen Tag ab-/anhaken
export const POST = route<IdCtx>(async (req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const { date, done } = await parseBody(req, habitToggle);
  assertFound(await prisma.habit.findFirst({ where: { id, userId: user.id } }), "Gewohnheit");
  const key = { habitId_date: { habitId: id, date } };
  const exists = await prisma.habitLog.findUnique({ where: key });
  const target = done ?? !exists;
  if (target && !exists) await prisma.habitLog.create({ data: { habitId: id, date } });
  if (!target && exists) await prisma.habitLog.delete({ where: key });
  return { done: target };
});
