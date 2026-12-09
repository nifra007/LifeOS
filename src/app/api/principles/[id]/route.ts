import { prisma } from "@/lib/prisma";
import { assertFound, parseBody, requireUser, route, type IdCtx } from "@/lib/api";
import { principleUpdate } from "@/lib/validators";

export const PATCH = route<IdCtx>(async (req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const data = await parseBody(req, principleUpdate);
  assertFound(await prisma.principle.findFirst({ where: { id, userId: user.id } }), "Prinzip");
  return prisma.principle.update({ where: { id }, data });
});

export const DELETE = route<IdCtx>(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  assertFound(await prisma.principle.findFirst({ where: { id, userId: user.id } }), "Prinzip");
  await prisma.principle.delete({ where: { id } });
  return { ok: true };
});
