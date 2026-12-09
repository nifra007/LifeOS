/**
 * Datums-Helfer rund um "dayKeys" (YYYY-MM-DD).
 * Alle Berechnungen auf dayKeys laufen in UTC, damit Wochentage/Monate
 * unabhängig von der Server-Zeitzone korrekt sind. Der dayKey selbst wird
 * immer in der lokalen Zeitzone des Nutzers bestimmt.
 */

export type DayKey = string;

export function todayKey(timeZone?: string): DayKey {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** dayKey einer Date in der lokalen Zeitzone des Laufzeitsystems (Browser). */
export function localKey(d: Date): DayKey {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseKey(key: DayKey): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatKey(d: Date): DayKey {
  return d.toISOString().slice(0, 10);
}

export function isDayKey(v: unknown): v is DayKey {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

export function addDays(key: DayKey, n: number): DayKey {
  const d = parseKey(key);
  d.setUTCDate(d.getUTCDate() + n);
  return formatKey(d);
}

export function diffDays(a: DayKey, b: DayKey): number {
  return Math.round((parseKey(a).getTime() - parseKey(b).getTime()) / 86_400_000);
}

export function weekday(key: DayKey): number {
  return parseKey(key).getUTCDay(); // 0 = So
}

export function daysInMonth(year: number, month1: number) {
  return new Date(Date.UTC(year, month1, 0)).getUTCDate();
}

/** Montag der Woche (ISO). */
export function startOfWeek(key: DayKey): DayKey {
  const wd = weekday(key);
  return addDays(key, -((wd + 6) % 7));
}

export function startOfMonth(key: DayKey): DayKey {
  return key.slice(0, 8) + "01";
}

export function endOfMonth(key: DayKey): DayKey {
  const [y, m] = key.split("-").map(Number);
  return `${key.slice(0, 8)}${String(daysInMonth(y, m)).padStart(2, "0")}`;
}

export function rangeKeys(from: DayKey, to: DayKey): DayKey[] {
  const out: DayKey[] = [];
  for (let k = from; k <= to; k = addDays(k, 1)) out.push(k);
  return out;
}

const dfLong = new Intl.DateTimeFormat("de-DE", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const dfShort = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", timeZone: "UTC" });
const dfMed = new Intl.DateTimeFormat("de-DE", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export const fmtLong = (key: DayKey) => dfLong.format(parseKey(key));
export const fmtShort = (key: DayKey) => dfShort.format(parseKey(key));
export const fmtMed = (key: DayKey) => dfMed.format(parseKey(key));

export function greeting(hour = new Date().getHours()) {
  if (hour < 11) return "Guten Morgen";
  if (hour < 17) return "Guten Tag";
  return "Guten Abend";
}
