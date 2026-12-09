import { prisma } from "@/lib/prisma";
import { parseBody, requireUser, route } from "@/lib/api";
import { recurringCreate } from "@/lib/validators";

export const GET = route(async () => {
  const user = await requireUser();
  return prisma.recurringTask.findMany({
    where: { userId: user.id },
    orderBy: [{ active: "desc" }, { frequency: "asc" }, { title: "asc" }],
    include: { habit: { select: { name: true, icon: true } } },
  });
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const data = await parseBody(req, recurringCreate);
  return prisma.recurringTask.create({ data: { ...data, userId: user.id } });
});
