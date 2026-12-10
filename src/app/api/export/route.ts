import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, route } from "@/lib/api";

// Vollständiger JSON-Export aller eigenen Daten
export const GET = route(async () => {
  const { id } = await requireUser();
  const where = { userId: id };
  const [tasks, recurringTasks, events, reviews, metrics, principles, quotes, informations, goals, habits] = await Promise.all([
    prisma.task.findMany({ where }),
    prisma.recurringTask.findMany({ where }),
    prisma.calendarEvent.findMany({ where }),
    prisma.dailyReview.findMany({ where }),
    prisma.dailyMetric.findMany({ where }),
    prisma.principle.findMany({ where }),
    prisma.quote.findMany({ where }),
    prisma.information.findMany({ where }),
    prisma.goal.findMany({ where }),
    prisma.habit.findMany({ where, include: { logs: true } }),
  ]);
  const body = JSON.stringify(
    { exportedAt: new Date().toISOString(), tasks, recurringTasks, events, reviews, metrics, principles, quotes, informations, goals, habits },
    null,
    2,
  );
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="life-os-export-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
});
