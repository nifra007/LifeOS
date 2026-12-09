import { prisma } from "@/lib/prisma";
import { addDays, rangeKeys, type DayKey } from "@/lib/dates";
import { avg, pct } from "@/lib/utils";

export interface DayPoint {
  date: DayKey;
  energy: number | null;
  mood: number | null;
  productivity: number | null;
  sleepQuality: number | null;
  completion: number | null;
  tasksDone: number;
  tasksTotal: number;
  habitsDone: number;
  water: number | null;
  steps: number | null;
  weight: number | null;
  bodyFat: number | null;
  restingHr: number | null;
}

export async function dailySeries(userId: string, from: DayKey, to: DayKey): Promise<DayPoint[]> {
  const [reviews, metrics, tasks, habitLogs] = await Promise.all([
    prisma.dailyReview.findMany({
      where: { userId, date: { gte: from, lte: to } },
      select: { date: true, energy: true, mood: true, productivity: true, sleepQuality: true },
    }),
    prisma.dailyMetric.findMany({ where: { userId, date: { gte: from, lte: to } } }),
    prisma.task.groupBy({
      by: ["date", "completed"],
      where: { userId, date: { gte: from, lte: to } },
      _count: { _all: true },
    }),
    prisma.habitLog.groupBy({
      by: ["date"],
      where: { habit: { userId }, date: { gte: from, lte: to } },
      _count: { _all: true },
    }),
  ]);
  const rMap = new Map(reviews.map((r) => [r.date, r]));
  const mMap = new Map(metrics.map((m) => [m.date, m]));
  const hMap = new Map(habitLogs.map((h) => [h.date, h._count._all]));
  const tMap = new Map<string, { done: number; total: number }>();
  for (const t of tasks) {
    const e = tMap.get(t.date) ?? { done: 0, total: 0 };
    e.total += t._count._all;
    if (t.completed) e.done += t._count._all;
    tMap.set(t.date, e);
  }
  return rangeKeys(from, to).map((date) => {
    const r = rMap.get(date);
    const m = mMap.get(date);
    const t = tMap.get(date);
    return {
      date,
      energy: r?.energy ?? null,
      mood: r?.mood ?? null,
      productivity: r?.productivity ?? null,
      sleepQuality: r?.sleepQuality ?? null,
      completion: t && t.total > 0 ? pct(t.done, t.total) : null,
      tasksDone: t?.done ?? 0,
      tasksTotal: t?.total ?? 0,
      habitsDone: hMap.get(date) ?? 0,
      water: m?.water ?? null,
      steps: m?.steps ?? null,
      weight: m?.weight ?? null,
      bodyFat: m?.bodyFat ?? null,
      restingHr: m?.restingHr ?? null,
    };
  });
}

export function summarize(series: DayPoint[]) {
  const done = series.reduce((a, p) => a + p.tasksDone, 0);
  const total = series.reduce((a, p) => a + p.tasksTotal, 0);
  return {
    energy: avg(series.map((p) => p.energy)),
    mood: avg(series.map((p) => p.mood)),
    productivity: avg(series.map((p) => p.productivity)),
    sleepQuality: avg(series.map((p) => p.sleepQuality)),
    completion: total ? pct(done, total) : null,
    reviewDays: series.filter((p) => p.mood != null || p.energy != null).length,
    steps: avg(series.map((p) => p.steps)),
    water: avg(series.map((p) => p.water)),
  };
}

export async function analytics(userId: string, to: DayKey, days: number) {
  const from = addDays(to, -(days - 1));
  const prevFrom = addDays(from, -days);
  const [series, prev] = await Promise.all([
    dailySeries(userId, from, to),
    dailySeries(userId, prevFrom, addDays(from, -1)),
  ]);
  return { from, to, days, series, summary: summarize(series), previous: summarize(prev) };
}
