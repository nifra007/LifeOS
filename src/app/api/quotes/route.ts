import { prisma } from "@/lib/prisma";
import { parseBody, requireUser, route } from "@/lib/api";
import { quoteCreate } from "@/lib/validators";

export const GET = route(async () => {
  const user = await requireUser();
  return prisma.quote.findMany({ where: { userId: user.id }, orderBy: [{ favorite: "desc" }, { createdAt: "desc" }] });
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const data = await parseBody(req, quoteCreate);
  return prisma.quote.create({ data: { ...data, userId: user.id } });
});
