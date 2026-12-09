import { prisma } from "@/lib/prisma";
import { addDays, type DayKey } from "@/lib/dates";

export interface StreakInfo {
  current: number;
  best: number;
  doneToday: boolean;
  total: number;
  last30: number;
}

/** Berechnet Streaks aus einer Menge erledigter Tage. Heute zählt mit, darf aber noch offen sein. */
export function computeStreak(dates: Set<DayKey>, today: DayKey): StreakInfo {
  const doneToday = dates.has(today);
  let current = 0;
  let cursor = doneToday ? today : addDays(today, -1);
  while (dates.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }
  const sorted = [...dates].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  const from30 = addDays(today, -29);
  const last30 = sorted.filter((d) => d >= from30 && d <= today).length;
  return { current, best, doneToday, total: dates.size, last30 };
}

export async function habitsWithStreaks(userId: string, today: DayKey, historyDays = 120) {
  const habits = await prisma.habit.findMany({
    where: { userId, archived: false },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { logs: { select: { date: true }, orderBy: { date: "desc" } } },
  });
  const from = addDays(today, -historyDays + 1);
  return habits.map(({ logs, ...h }) => {
    const set = new Set(logs.map((l) => l.date));
    return {
      ...h,
      streak: computeStreak(set, today),
      history: logs.map((l) => l.date).filter((d) => d >= from && d <= today),
    };
  });
}
