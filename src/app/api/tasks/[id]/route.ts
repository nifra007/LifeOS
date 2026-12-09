import { prisma } from "@/lib/prisma";
import { assertFound, parseBody, requireUser, route, type IdCtx } from "@/lib/api";
import { taskUpdate } from "@/lib/validators";
import { syncHabitFromTask } from "@/lib/services/tasks";

export const PATCH = route<IdCtx>(async (req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const data = await parseBody(req, taskUpdate);
  const existing = assertFound(await prisma.task.findFirst({ where: { id, userId: user.id } }), "Aufgabe");

  const completedAt =
    data.completed === undefined ? undefined : data.completed ? existing.completedAt ?? new Date() : null;
  const task = await prisma.task.update({ where: { id }, data: { ...data, completedAt } });

  // Erledigt-Status oder Datum geändert → Habit-Log nachziehen
  if (data.completed !== undefined || data.date !== undefined) {
    if (data.date && data.date !== existing.date && existing.completed) {
      await syncHabitFromTask({ habitId: existing.habitId, date: existing.date, completed: false });
    }
    await syncHabitFromTask(task);
  }
  return task;
});

export const DELETE = route<IdCtx>(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const task = assertFound(await prisma.task.findFirst({ where: { id, userId: user.id } }), "Aufgabe");
  await prisma.task.delete({ where: { id } });
  if (task.completed) await syncHabitFromTask({ ...task, completed: false });
  return { ok: true };
});
