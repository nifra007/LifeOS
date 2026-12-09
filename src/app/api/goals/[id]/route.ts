import { prisma } from "@/lib/prisma";
import { assertFound, HttpError, parseBody, requireUser, route, type IdCtx } from "@/lib/api";
import { goalUpdate } from "@/lib/validators";

export const PATCH = route<IdCtx>(async (req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const data = await parseBody(req, goalUpdate);
  assertFound(await prisma.goal.findFirst({ where: { id, userId: user.id } }), "Ziel");
  if (data.parentId) {
    // Zyklen verhindern: neues Elternziel darf kein Nachfahre sein
    let cursor: string | null = data.parentId;
    while (cursor) {
      if (cursor === id) throw new HttpError(400, "Ein Ziel kann nicht sich selbst untergeordnet werden");
      const p: { parentId: string | null } | null = await prisma.goal.findFirst({
        where: { id: cursor, userId: user.id },
        select: { parentId: true },
      });
      if (!p) throw new HttpError(400, "Übergeordnetes Ziel nicht gefunden");
      cursor = p.parentId;
    }
  }
  const patch = { ...data };
  if (data.status === "COMPLETED" && data.progress === undefined) patch.progress = 100;
  if (data.progress === 100 && data.status === undefined) patch.status = "COMPLETED";
  return prisma.goal.update({ where: { id }, data: patch });
});

export const DELETE = route<IdCtx>(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  assertFound(await prisma.goal.findFirst({ where: { id, userId: user.id } }), "Ziel");
  await prisma.goal.delete({ where: { id } });
  return { ok: true };
});
