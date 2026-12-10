// Client-seitige Typen (JSON-serialisierte Prisma-Modelle)
import type {
  Task as PTask,
  RecurringTask as PRecurring,
  CalendarEvent as PEvent,
  DailyReview,
  DailyMetric,
  Principle,
  Quote,
  Information,
  Goal,
  Habit,
} from "@prisma/client";
import type { z } from "zod";
import type { informationCreate, ImportDay, principleCreate, quoteCreate } from "@/lib/validators";

type Jsonify<T> = { [K in keyof T]: T[K] extends Date ? string : T[K] extends Date | null ? string | null : T[K] };

export type Task = Jsonify<PTask> & {
  recurringTask?: { frequency: PRecurring["frequency"] } | null;
  habit?: { name: string; icon: string } | null;
};
export type RecurringTask = Jsonify<PRecurring> & { habit?: { name: string; icon: string } | null };
export type CalendarEvent = Jsonify<PEvent>;
export type Review = Jsonify<DailyReview>;
export type Metric = Jsonify<DailyMetric>;
export type PrincipleT = Jsonify<Principle>;
export type QuoteT = Jsonify<Quote>;
export type InformationT = Jsonify<Information>;

/** Vorschau des KI-Imports: duplicate/existing markieren, was es schon gibt. */
export interface ImportDraft {
  principles: (z.infer<typeof principleCreate> & { duplicate: boolean })[];
  quotes: (z.infer<typeof quoteCreate> & { duplicate: boolean })[];
  informations: (z.infer<typeof informationCreate> & { duplicate: boolean })[];
  days: (ImportDay & { existing: boolean })[];
  notes: string | null;
  skipped: number;
  model: string;
}
export type GoalT = Jsonify<Goal>;

export interface StreakInfo {
  current: number;
  best: number;
  doneToday: boolean;
  total: number;
  last30: number;
}
export type HabitWithStreak = Jsonify<Habit> & { streak: StreakInfo; history: string[] };

export interface RateStat {
  total: number;
  done: number;
  rate: number;
  from: string;
  to: string;
}
export interface CompletionStats {
  day: RateStat;
  week: RateStat;
  month: RateStat;
  year: RateStat;
}

export interface DayPoint {
  date: string;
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

export interface Summary {
  energy: number | null;
  mood: number | null;
  productivity: number | null;
  sleepQuality: number | null;
  completion: number | null;
  reviewDays: number;
  steps: number | null;
  water: number | null;
}

export interface DailySelection {
  date: string;
  principle: PrincipleT | null;
  quote: QuoteT | null;
  showMorning: boolean;
}
