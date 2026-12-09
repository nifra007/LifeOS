import { prisma } from "@/lib/prisma";
import { parseBody, requireUser, route } from "@/lib/api";
import { settingsUpdate } from "@/lib/validators";

export const GET = route(async () => {
  const user = await requireUser();
  return prisma.user.findUnique({
    where: { id: user.id },
    select: { name: true, email: true, timezone: true, createdAt: true },
  });
});

export const PATCH = route(async (req) => {
  const user = await requireUser();
  const data = await parseBody(req, settingsUpdate);
  return prisma.user.update({ where: { id: user.id }, data, select: { name: true, email: true, timezone: true } });
});
