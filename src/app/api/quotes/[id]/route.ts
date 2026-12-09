import { prisma } from "@/lib/prisma";
import { assertFound, parseBody, requireUser, route, type IdCtx } from "@/lib/api";
import { quoteUpdate } from "@/lib/validators";

export const PATCH = route<IdCtx>(async (req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const data = await parseBody(req, quoteUpdate);
  assertFound(await prisma.quote.findFirst({ where: { id, userId: user.id } }), "Zitat");
  return prisma.quote.update({ where: { id }, data });
});

export const DELETE = route<IdCtx>(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  assertFound(await prisma.quote.findFirst({ where: { id, userId: user.id } }), "Zitat");
  await prisma.quote.delete({ where: { id } });
  return { ok: true };
});
