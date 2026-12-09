import type { Frequency, Recurrence } from "@prisma/client";
import { daysInMonth, diffDays, parseKey, weekday, type DayKey } from "./dates";

export interface RecurringRule {
  frequency: Frequency;
  interval: number;
  daysOfWeek: number[];
  dayOfMonth: number | null;
  monthOfYear: number | null;
  startDate: DayKey;
  endDate: DayKey | null;
  active?: boolean;
}

/** Ist eine wiederkehrende Aufgabe an diesem Tag fällig? */
export function isDueOn(rule: RecurringRule, key: DayKey): boolean {
  if (rule.active === false) return false;
  if (key < rule.startDate) return false;
  if (rule.endDate && key > rule.endDate) return false;
  const interval = Math.max(1, rule.interval || 1);
  const d = parseKey(key);
  const s = parseKey(rule.startDate);

  switch (rule.frequency) {
    case "DAILY":
      return diffDays(key, rule.startDate) % interval === 0;
    case "WEEKLY": {
      const days = rule.daysOfWeek.length ? rule.daysOfWeek : [weekday(rule.startDate)];
      if (!days.includes(weekday(key))) return false;
      // Wochen seit Start (Wochen beginnen Montag)
      const monday = (k: DayKey) => diffDays(k, "1970-01-05") - ((weekday(k) + 6) % 7);
      const weeks = Math.round((monday(key) - monday(rule.startDate)) / 7);
      return weeks % interval === 0;
    }
    case "MONTHLY": {
      const months = (d.getUTCFullYear() - s.getUTCFullYear()) * 12 + (d.getUTCMonth() - s.getUTCMonth());
      if (months % interval !== 0) return false;
      const target = rule.dayOfMonth ?? s.getUTCDate();
      const dim = daysInMonth(d.getUTCFullYear(), d.getUTCMonth() + 1);
      return d.getUTCDate() === Math.min(target, dim);
    }
    case "YEARLY": {
      const years = d.getUTCFullYear() - s.getUTCFullYear();
      if (years % interval !== 0) return false;
      const month = rule.monthOfYear ?? s.getUTCMonth() + 1;
      if (d.getUTCMonth() + 1 !== month) return false;
      const target = rule.dayOfMonth ?? s.getUTCDate();
      return d.getUTCDate() === Math.min(target, daysInMonth(d.getUTCFullYear(), month));
    }
  }
}

export function describeRule(rule: Pick<RecurringRule, "frequency" | "interval" | "daysOfWeek" | "dayOfMonth" | "monthOfYear">) {
  const n = Math.max(1, rule.interval || 1);
  const wd = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  const months = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  switch (rule.frequency) {
    case "DAILY":
      return n === 1 ? "Täglich" : `Alle ${n} Tage`;
    case "WEEKLY": {
      const days = [...rule.daysOfWeek].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => wd[d]).join(", ");
      return `${n === 1 ? "Wöchentlich" : `Alle ${n} Wochen`}${days ? ` · ${days}` : ""}`;
    }
    case "MONTHLY":
      return `${n === 1 ? "Monatlich" : `Alle ${n} Monate`}${rule.dayOfMonth ? ` · am ${rule.dayOfMonth}.` : ""}`;
    case "YEARLY":
      return `${n === 1 ? "Jährlich" : `Alle ${n} Jahre`}${
        rule.monthOfYear ? ` · ${rule.dayOfMonth ?? 1}. ${months[rule.monthOfYear - 1]}` : ""
      }`;
  }
}

// ───────────── Kalendertermine: Wiederholungen expandieren (im Browser, lokale Zeit) ─────────────

export interface EventLike {
  id: string;
  title: string;
  start: string | Date;
  end: string | Date;
  allDay: boolean;
  recurrence: Recurrence;
  recurrenceEnd: string | Date | null;
}

export interface Occurrence<T> {
  event: T;
  start: Date;
  end: Date;
  /** eindeutige ID je Vorkommen */
  key: string;
}

function step(date: Date, rec: Recurrence, n: number): Date {
  const d = new Date(date);
  switch (rec) {
    case "DAILY":
      d.setDate(d.getDate() + n);
      break;
    case "WEEKLY":
      d.setDate(d.getDate() + 7 * n);
      break;
    case "MONTHLY":
      d.setMonth(d.getMonth() + n);
      break;
    case "YEARLY":
      d.setFullYear(d.getFullYear() + n);
      break;
    default:
      break;
  }
  return d;
}

/** Erzeugt alle Vorkommen im Bereich [rangeStart, rangeEnd) – Arithmetik in lokaler Zeit (DST-sicher). */
export function expandEvents<T extends EventLike>(events: T[], rangeStart: Date, rangeEnd: Date): Occurrence<T>[] {
  const out: Occurrence<T>[] = [];
  for (const ev of events) {
    const start = new Date(ev.start);
    const end = new Date(ev.end);
    const duration = end.getTime() - start.getTime();
    if (ev.recurrence === "NONE") {
      if (end > rangeStart && start < rangeEnd) out.push({ event: ev, start, end, key: ev.id });
      continue;
    }
    const until = ev.recurrenceEnd ? new Date(ev.recurrenceEnd) : null;
    // Grobe Vorspulung, um nicht ab Jahr 0 zu iterieren
    let i = 0;
    if (ev.recurrence === "DAILY" || ev.recurrence === "WEEKLY") {
      const per = ev.recurrence === "DAILY" ? 86_400_000 : 7 * 86_400_000;
      i = Math.max(0, Math.floor((rangeStart.getTime() - start.getTime() - duration) / per) - 1);
    }
    for (let guard = 0; guard < 1000; guard++, i++) {
      const s = step(start, ev.recurrence, i);
      if (s >= rangeEnd) break;
      if (until && s > until) break;
      const e = new Date(s.getTime() + duration);
      if (e > rangeStart) out.push({ event: ev, start: s, end: e, key: `${ev.id}::${s.toISOString()}` });
    }
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime());
}
