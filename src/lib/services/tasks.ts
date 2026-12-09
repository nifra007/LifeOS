import { prisma } from "@/lib/prisma";
import { isDueOn } from "@/lib/recurrence";
import { addDays, endOfMonth, startOfMonth, startOfWeek, type DayKey } from "@/lib/dates";
import { pct } from "@/lib/utils";

/**
 * Überträgt fällige wiederkehrende Aufgaben in die Tagescheckliste.
 * Idempotent: jede (Regel, Tag)-Kombination wird nur einmal erzeugt.
 */
export async function ensureDay(userId: string, date: DayKey) {
  const rules = await prisma.recurringTask.findMany({
    where: { userId, active: true, startDate: { lte: date }, OR: [{ endDate: null }, { endDate: { gte: date } }] },
  });
  const due = rules.filter((r) => isDueOn(r, date));
  if (due.length === 0) return;

  const existing = await prisma.recurringOccurrence.findMany({
    where: { date, recurringTaskId: { in: due.map((r) => r.id) } },
    select: { recurringTaskId: true },
  });
  const done = new Set(existing.map((e) => e.recurringTaskId));
  const todo = due.filter((r) => !done.has(r.id));
  if (todo.length === 0) return;

  await prisma.$transaction(async (tx) => {
    for (const r of todo) {
      // createMany + skipDuplicates schützt vor parallelen Requests
      const res = await tx.recurringOccurrence.createMany({
        data: [{ recurringTaskId: r.id, date }],
        skipDuplicates: true,
      });
      if (res.count === 0) continue;
      await tx.task.create({
        data: {
          userId,
          date,
          title: r.title,
          description: r.description,
          category: r.category,
          priority: r.priority,
          dueTime: r.dueTime,
          recurringTaskId: r.id,
          habitId: r.habitId,
        },
      });
    }
  });
}

/** Entfernt noch offene, zukünftige Instanzen einer Regel (z. B. nach Änderung/Löschung). */
export async function pruneFutureInstances(recurringTaskId: string, fromDate: DayKey) {
  await prisma.task.deleteMany({ where: { recurringTaskId, completed: false, date: { gte: fromDate } } });
  await prisma.recurringOccurrence.deleteMany({ where: { recurringTaskId, date: { gte: fromDate } } });
}

async function rate(userId: string, from: DayKey, to: DayKey) {
  const [total, done] = await Promise.all([
    prisma.task.count({ where: { userId, date: { gte: from, lte: to } } }),
    prisma.task.count({ where: { userId, date: { gte: from, lte: to }, completed: true } }),
  ]);
  return { total, done, rate: pct(done, total), from, to };
}

/** Erfüllungsquoten für Tag, Woche, Monat, Jahr rund um `date`. */
export async function completionStats(userId: string, date: DayKey) {
  const year = date.slice(0, 4);
  const [day, week, month, yearStats] = await Promise.all([
    rate(userId, date, date),
    rate(userId, startOfWeek(date), addDays(startOfWeek(date), 6)),
    rate(userId, startOfMonth(date), endOfMonth(date)),
    rate(userId, `${year}-01-01`, `${year}-12-31`),
  ]);
  return { day, week, month, year: yearStats };
}

/** Wenn eine Aufgabe mit Gewohnheit verknüpft ist, Habit-Log synchron halten. */
export async function syncHabitFromTask(task: { habitId: string | null; date: string; completed: boolean }) {
  if (!task.habitId) return;
  if (task.completed) {
    await prisma.habitLog.upsert({
      where: { habitId_date: { habitId: task.habitId, date: task.date } },
      create: { habitId: task.habitId, date: task.date },
      update: {},
    });
  } else {
    await prisma.habitLog.deleteMany({ where: { habitId: task.habitId, date: task.date } });
  }
}
