import { prisma } from "@/lib/prisma";
import { assertFound, parseBody, requireUser, route, type IdCtx } from "@/lib/api";
import { informationUpdate } from "@/lib/validators";

export const PATCH = route<IdCtx>(async (req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const data = await parseBody(req, informationUpdate);
  assertFound(await prisma.information.findFirst({ where: { id, userId: user.id } }), "Information");
  return prisma.information.update({ where: { id }, data });
});

export const DELETE = route<IdCtx>(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  assertFound(await prisma.information.findFirst({ where: { id, userId: user.id } }), "Information");
  await prisma.information.delete({ where: { id } });
  return { ok: true };
});
