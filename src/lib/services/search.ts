import { prisma } from "@/lib/prisma";

export interface SearchHit {
  type: "task" | "review" | "goal" | "principle" | "quote" | "information" | "event" | "recurring";
  id: string;
  title: string;
  subtitle?: string;
  href: string;
}

const ci = (q: string) => ({ contains: q, mode: "insensitive" as const });

function snippet(text: string | null | undefined, q: string, len = 90) {
  if (!text) return undefined;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text.slice(0, len);
  const start = Math.max(0, i - 30);
  return (start > 0 ? "…" : "") + text.slice(start, start + len) + (start + len < text.length ? "…" : "");
}

export async function globalSearch(userId: string, q: string): Promise<SearchHit[]> {
  const take = 6;
  const [tasks, recurring, reviews, goals, principles, quotes, informations, events] = await Promise.all([
    prisma.task.findMany({
      where: { userId, OR: [{ title: ci(q) }, { description: ci(q) }, { category: ci(q) }] },
      orderBy: { date: "desc" },
      take,
    }),
    prisma.recurringTask.findMany({ where: { userId, OR: [{ title: ci(q) }, { description: ci(q) }] }, take }),
    prisma.dailyReview.findMany({
      where: {
        userId,
        OR: [
          { activities: ci(q) },
          { nutrition: ci(q) },
          { learning: ci(q) },
          { thoughts: ci(q) },
          { sleepNotes: ci(q) },
          { symptomsNotes: ci(q) },
          { bowelNotes: ci(q) },
        ],
      },
      orderBy: { date: "desc" },
      take,
    }),
    prisma.goal.findMany({ where: { userId, OR: [{ title: ci(q) }, { description: ci(q) }] }, take }),
    prisma.principle.findMany({
      where: { userId, OR: [{ title: ci(q) }, { description: ci(q) }, { category: ci(q) }, { tags: { has: q } }] },
      take,
    }),
    prisma.quote.findMany({
      where: { userId, OR: [{ text: ci(q) }, { author: ci(q) }, { source: ci(q) }, { tags: { has: q } }] },
      take,
    }),
    prisma.information.findMany({
      where: { userId, OR: [{ title: ci(q) }, { content: ci(q) }, { topic: ci(q) }, { tags: { has: q } }] },
      take,
    }),
    prisma.calendarEvent.findMany({
      where: { userId, OR: [{ title: ci(q) }, { description: ci(q) }, { category: ci(q) }] },
      orderBy: { start: "desc" },
      take,
    }),
  ]);

  return [
    ...tasks.map((t) => ({
      type: "task" as const,
      id: t.id,
      title: t.title,
      subtitle: `${t.date} · ${t.category}${t.completed ? " · erledigt" : ""}`,
      href: `/today?date=${t.date}`,
    })),
    ...recurring.map((r) => ({ type: "recurring" as const, id: r.id, title: r.title, subtitle: r.category, href: "/recurring" })),
    ...reviews.map((r) => ({
      type: "review" as const,
      id: r.id,
      title: `Review vom ${r.date}`,
      subtitle: snippet([r.activities, r.learning, r.thoughts, r.nutrition, r.sleepNotes, r.symptomsNotes].find((x) => x?.toLowerCase().includes(q.toLowerCase())), q),
      href: `/review?date=${r.date}`,
    })),
    ...goals.map((g) => ({ type: "goal" as const, id: g.id, title: g.title, subtitle: `${g.progress}%`, href: `/goals?focus=${g.id}` })),
    ...principles.map((p) => ({
      type: "principle" as const,
      id: p.id,
      title: p.title,
      subtitle: snippet(p.description, q),
      href: `/principles?q=${encodeURIComponent(p.title)}`,
    })),
    ...quotes.map((x) => ({
      type: "quote" as const,
      id: x.id,
      title: `„${x.text.slice(0, 80)}${x.text.length > 80 ? "…" : ""}“`,
      subtitle: x.author ?? undefined,
      href: `/quotes?q=${encodeURIComponent(x.text.slice(0, 30))}`,
    })),
    ...informations.map((i) => ({
      type: "information" as const,
      id: i.id,
      title: i.title,
      subtitle: `${i.topic} · ${snippet(i.content, q, 60) ?? ""}`,
      href: `/information?q=${encodeURIComponent(i.title)}`,
    })),
    ...events.map((e) => ({
      type: "event" as const,
      id: e.id,
      title: e.title,
      subtitle: e.start.toISOString().slice(0, 10),
      href: `/calendar?date=${e.start.toISOString().slice(0, 10)}`,
    })),
  ];
}
