import { prisma } from "@/lib/prisma";
import { assertFound, parseBody, requireUser, route, type IdCtx } from "@/lib/api";
import { eventUpdate } from "@/lib/validators";

export const PATCH = route<IdCtx>(async (req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const data = await parseBody(req, eventUpdate);
  assertFound(await prisma.calendarEvent.findFirst({ where: { id, userId: user.id } }), "Termin");
  return prisma.calendarEvent.update({ where: { id }, data });
});

export const DELETE = route<IdCtx>(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  assertFound(await prisma.calendarEvent.findFirst({ where: { id, userId: user.id } }), "Termin");
  await prisma.calendarEvent.delete({ where: { id } });
  return { ok: true };
});
