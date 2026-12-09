import { prisma } from "@/lib/prisma";
import { assertFound, parseBody, requireUser, route, type IdCtx } from "@/lib/api";
import { todayKey } from "@/lib/dates";
import { recurringUpdate } from "@/lib/validators";
import { pruneFutureInstances } from "@/lib/services/tasks";

export const PATCH = route<IdCtx>(async (req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const data = await parseBody(req, recurringUpdate);
  assertFound(await prisma.recurringTask.findFirst({ where: { id, userId: user.id } }), "Wiederholung");
  const updated = await prisma.recurringTask.update({ where: { id }, data });
  // Offene Instanzen ab heute neu erzeugen lassen, damit Änderungen greifen
  await pruneFutureInstances(id, todayKey(user.timezone));
  return updated;
});

export const DELETE = route<IdCtx>(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  assertFound(await prisma.recurringTask.findFirst({ where: { id, userId: user.id } }), "Wiederholung");
  await pruneFutureInstances(id, todayKey(user.timezone));
  await prisma.recurringTask.delete({ where: { id } });
  return { ok: true };
});
