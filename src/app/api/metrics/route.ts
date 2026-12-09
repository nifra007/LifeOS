import { prisma } from "@/lib/prisma";
import { parseBody, requireUser, route } from "@/lib/api";
import { metricUpsert } from "@/lib/validators";

export const PUT = route(async (req) => {
  const user = await requireUser();
  const { date, ...data } = await parseBody(req, metricUpsert);
  return prisma.dailyMetric.upsert({
    where: { userId_date: { userId: user.id, date } },
    create: { userId: user.id, date, ...data },
    update: data,
  });
});
