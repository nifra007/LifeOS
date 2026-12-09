import { prisma } from "@/lib/prisma";
import { HttpError, parseBody, requireUser, route } from "@/lib/api";
import { goalCreate } from "@/lib/validators";

export const GET = route(async () => {
  const user = await requireUser();
  return prisma.goal.findMany({ where: { userId: user.id }, orderBy: [{ targetDate: "asc" }, { createdAt: "asc" }] });
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const data = await parseBody(req, goalCreate);
  if (data.parentId) {
    const parent = await prisma.goal.findFirst({ where: { id: data.parentId, userId: user.id } });
    if (!parent) throw new HttpError(400, "Übergeordnetes Ziel nicht gefunden");
  }
  return prisma.goal.create({
    data: { ...data, userId: user.id, progress: data.status === "COMPLETED" ? 100 : data.progress },
  });
});
