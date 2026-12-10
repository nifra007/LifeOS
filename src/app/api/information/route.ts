import { prisma } from "@/lib/prisma";
import { parseBody, requireUser, route } from "@/lib/api";
import { informationCreate } from "@/lib/validators";

export const GET = route(async () => {
  const user = await requireUser();
  return prisma.information.findMany({
    where: { userId: user.id },
    orderBy: [{ topic: "asc" }, { favorite: "desc" }, { createdAt: "desc" }],
  });
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const data = await parseBody(req, informationCreate);
  return prisma.information.create({ data: { ...data, userId: user.id } });
});
