import { prisma } from "@/lib/prisma";
import { parseBody, requireUser, route } from "@/lib/api";
import { principleCreate } from "@/lib/validators";

export const GET = route(async () => {
  const user = await requireUser();
  return prisma.principle.findMany({ where: { userId: user.id }, orderBy: [{ favorite: "desc" }, { createdAt: "desc" }] });
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const data = await parseBody(req, principleCreate);
  return prisma.principle.create({ data: { ...data, userId: user.id } });
});
