import { prisma } from "@/lib/prisma";
import { addDays, type DayKey } from "@/lib/dates";

function pick<T extends { id: string; favorite: boolean }>(items: T[], avoid?: string | null): T | null {
  if (items.length === 0) return null;
  const pool = items.length > 1 && avoid ? items.filter((i) => i.id !== avoid) : items;
  // Favoriten erscheinen doppelt so häufig
  const weighted = pool.flatMap((i) => (i.favorite ? [i, i] : [i]));
  return weighted[Math.floor(Math.random() * weighted.length)];
}

/** Liefert (und erzeugt ggf.) Prinzip & Zitat des Tages. */
export async function getDailySelection(userId: string, date: DayKey, opts: { reroll?: "principle" | "quote" } = {}) {
  let sel = await prisma.dailySelection.findUnique({ where: { userId_date: { userId, date } } });

  const needPrinciple = !sel?.principleId || opts.reroll === "principle";
  const needQuote = !sel?.quoteId || opts.reroll === "quote";

  if (!sel || needPrinciple || needQuote) {
    const yesterday = await prisma.dailySelection.findUnique({
      where: { userId_date: { userId, date: addDays(date, -1) } },
    });
    const [principles, quotes] = await Promise.all([
      needPrinciple ? prisma.principle.findMany({ where: { userId }, select: { id: true, favorite: true } }) : [],
      needQuote ? prisma.quote.findMany({ where: { userId }, select: { id: true, favorite: true } }) : [],
    ]);
    const principleId = needPrinciple
      ? pick(principles, opts.reroll ? sel?.principleId : yesterday?.principleId)?.id ?? null
      : sel!.principleId;
    const quoteId = needQuote ? pick(quotes, opts.reroll ? sel?.quoteId : yesterday?.quoteId)?.id ?? null : sel!.quoteId;

    sel = await prisma.dailySelection.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date, principleId, quoteId },
      update: { principleId, quoteId },
    });
  }

  const full = await prisma.dailySelection.findUniqueOrThrow({
    where: { id: sel.id },
    include: { principle: true, quote: true },
  });
  return {
    date,
    principle: full.principle,
    quote: full.quote,
    showMorning: !full.morningSeenAt,
  };
}

export async function markMorningSeen(userId: string, date: DayKey) {
  await prisma.dailySelection.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, morningSeenAt: new Date() },
    update: { morningSeenAt: new Date() },
  });
}
