import { prisma } from "@/lib/prisma";
import { HttpError, parseBody, requireUser, route, searchParam } from "@/lib/api";
import { isDayKey } from "@/lib/dates";
import { reviewUpsert } from "@/lib/validators";

// GET /api/reviews?date=…  → Review des Tages (oder null)
// GET /api/reviews?limit=… → letzte Reviews
export const GET = route(async (req) => {
  const user = await requireUser();
  const date = searchParam(req, "date");
  if (date) {
    if (!isDayKey(date)) throw new HttpError(400, "Ungültiges Datum");
    const [review, metric] = await Promise.all([
      prisma.dailyReview.findUnique({ where: { userId_date: { userId: user.id, date } } }),
      prisma.dailyMetric.findUnique({ where: { userId_date: { userId: user.id, date } } }),
    ]);
    return { review, metric };
  }
  const limit = Math.min(Number(searchParam(req, "limit") ?? 30) || 30, 365);
  return prisma.dailyReview.findMany({ where: { userId: user.id }, orderBy: { date: "desc" }, take: limit });
});

// PUT → Autosave (Teil-Updates erlaubt)
export const PUT = route(async (req) => {
  const user = await requireUser();
  const { date, ...data } = await parseBody(req, reviewUpsert);
  return prisma.dailyReview.upsert({
    where: { userId_date: { userId: user.id, date } },
    create: { userId: user.id, date, ...data, symptoms: data.symptoms ?? [] },
    update: data,
  });
});
