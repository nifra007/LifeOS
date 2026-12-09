import { prisma } from "@/lib/prisma";
import { assertFound, parseBody, requireUser, route, type IdCtx } from "@/lib/api";
import { habitUpdate } from "@/lib/validators";

export const PATCH = route<IdCtx>(async (req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const data = await parseBody(req, habitUpdate);
  assertFound(await prisma.habit.findFirst({ where: { id, userId: user.id } }), "Gewohnheit");
  return prisma.habit.update({ where: { id }, data });
});

export const DELETE = route<IdCtx>(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  assertFound(await prisma.habit.findFirst({ where: { id, userId: user.id } }), "Gewohnheit");
  await prisma.habit.delete({ where: { id } });
  return { ok: true };
});
