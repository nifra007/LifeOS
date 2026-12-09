import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertFound, requireUser, route, type IdCtx } from "@/lib/api";
import { dayKeySchema } from "@/lib/validators";

const body = z.object({ date: dayKeySchema.optional() });

// POST /api/tasks/:id/duplicate  { date? }  → Kopie (ohne Wiederholungs-Verknüpfung)
export const POST = route<IdCtx>(async (req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const { date } = body.parse(await req.json().catch(() => ({})));
  const t = assertFound(await prisma.task.findFirst({ where: { id, userId: user.id } }), "Aufgabe");
  return prisma.task.create({
    data: {
      userId: user.id,
      date: date ?? t.date,
      title: date && date !== t.date ? t.title : `${t.title} (Kopie)`,
      description: t.description,
      category: t.category,
      priority: t.priority,
      dueTime: t.dueTime,
      habitId: t.habitId,
      sortOrder: t.sortOrder + 1,
    },
  });
});
