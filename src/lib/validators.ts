import { z } from "zod";

const dayKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Datum im Format YYYY-MM-DD");
const time = z.string().regex(/^\d{2}:\d{2}$/, "Zeit im Format HH:mm");
const optText = z.string().trim().max(20_000).nullish().transform((v) => (v ? v : null));
const priority = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);
const tags = z.array(z.string().trim().min(1).max(40)).max(30).default([]);
const score = z.number().int().min(1).max(10).nullable();

export const taskCreate = z.object({
  date: dayKey,
  title: z.string().trim().min(1).max(200),
  description: optText,
  category: z.string().trim().min(1).max(50).default("Allgemein"),
  priority: priority.default("MEDIUM"),
  dueTime: time.nullish(),
  habitId: z.string().nullish(),
});
export const taskUpdate = taskCreate.partial().extend({
  completed: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export const recurringCreate = z.object({
  title: z.string().trim().min(1).max(200),
  description: optText,
  category: z.string().trim().min(1).max(50).default("Allgemein"),
  priority: priority.default("MEDIUM"),
  dueTime: time.nullish(),
  frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]),
  interval: z.number().int().min(1).max(365).default(1),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).default([]),
  dayOfMonth: z.number().int().min(1).max(31).nullish(),
  monthOfYear: z.number().int().min(1).max(12).nullish(),
  startDate: dayKey,
  endDate: dayKey.nullish(),
  active: z.boolean().default(true),
  habitId: z.string().nullish(),
});
export const recurringUpdate = recurringCreate.partial();

export const eventCreate = z
  .object({
    title: z.string().trim().min(1).max(200),
    description: optText,
    category: z.string().trim().min(1).max(50).default("Allgemein"),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#6366f1"),
    start: z.coerce.date(),
    end: z.coerce.date(),
    allDay: z.boolean().default(false),
    recurrence: z.enum(["NONE", "DAILY", "WEEKLY", "MONTHLY", "YEARLY"]).default("NONE"),
    recurrenceEnd: z.coerce.date().nullish(),
  })
  .refine((v) => v.end >= v.start, { message: "Ende muss nach dem Start liegen", path: ["end"] });
export const eventUpdate = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: optText.optional(),
  category: z.string().trim().min(1).max(50).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  start: z.coerce.date().optional(),
  end: z.coerce.date().optional(),
  allDay: z.boolean().optional(),
  recurrence: z.enum(["NONE", "DAILY", "WEEKLY", "MONTHLY", "YEARLY"]).optional(),
  recurrenceEnd: z.coerce.date().nullish(),
});

export const reviewUpsert = z.object({
  date: dayKey,
  activities: optText.optional(),
  nutrition: optText.optional(),
  learning: optText.optional(),
  thoughts: optText.optional(),
  energy: score.optional(),
  mood: score.optional(),
  productivity: score.optional(),
  sleepQuality: score.optional(),
  sleepNotes: optText.optional(),
  bowel: z.enum(["NONE", "NORMAL", "VERY_GOOD", "DIARRHEA", "CONSTIPATION", "MULTIPLE"]).nullable().optional(),
  bowelNotes: optText.optional(),
  symptoms: z.array(z.string().max(60)).max(20).optional(),
  symptomsNotes: optText.optional(),
});

const optNum = (min: number, max: number) => z.number().min(min).max(max).nullable().optional();
export const metricUpsert = z.object({
  date: dayKey,
  water: optNum(0, 20),
  steps: z.number().int().min(0).max(200_000).nullable().optional(),
  weight: optNum(20, 400),
  bodyFat: optNum(1, 80),
  restingHr: z.number().int().min(20).max(220).nullable().optional(),
});

export const principleCreate = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(10_000),
  category: z.string().trim().min(1).max(50).default("Leben"),
  source: optText,
  tags,
  favorite: z.boolean().default(false),
});
export const principleUpdate = principleCreate.partial();

export const quoteCreate = z.object({
  text: z.string().trim().min(1).max(5_000),
  author: optText,
  source: optText,
  tags,
  favorite: z.boolean().default(false),
});
export const quoteUpdate = quoteCreate.partial();

export const informationCreate = z.object({
  topic: z.string().trim().min(1).max(60).default("Allgemein"),
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(20_000),
  source: optText,
  tags,
  favorite: z.boolean().default(false),
});
export const informationUpdate = informationCreate.partial();

// KI-Import: was nach der Vorschau tatsächlich gespeichert wird.
export const importDay = z.object({
  date: dayKey,
  energy: score.optional(),
  mood: score.optional(),
  productivity: score.optional(),
  sleepQuality: score.optional(),
  sleepNotes: optText.optional(),
  activities: optText.optional(),
  nutrition: optText.optional(),
  learning: optText.optional(),
  thoughts: optText.optional(),
  symptoms: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  symptomsNotes: optText.optional(),
  water: z.number().min(0).max(20).nullable().optional(),
  steps: z.number().int().min(0).max(200_000).nullable().optional(),
  weight: z.number().min(20).max(400).nullable().optional(),
  bodyFat: z.number().min(1).max(80).nullable().optional(),
  restingHr: z.number().int().min(20).max(220).nullable().optional(),
});
export const importApply = z.object({
  principles: z.array(principleCreate).max(500).default([]),
  quotes: z.array(quoteCreate).max(500).default([]),
  informations: z.array(informationCreate).max(500).default([]),
  days: z.array(importDay).max(1000).default([]),
});
export type ImportApply = z.infer<typeof importApply>;
export type ImportDay = z.infer<typeof importDay>;

export const goalCreate = z.object({
  title: z.string().trim().min(1).max(200),
  description: optText,
  level: z.enum(["YEAR", "QUARTER", "MONTH", "WEEK", "DAY"]),
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "ON_HOLD", "ABANDONED"]).default("NOT_STARTED"),
  progress: z.number().int().min(0).max(100).default(0),
  targetDate: dayKey.nullish(),
  parentId: z.string().nullish(),
});
export const goalUpdate = goalCreate.partial();

export const habitCreate = z.object({
  name: z.string().trim().min(1).max(80),
  category: z.enum(["READING", "LEARNING", "SPORT", "NUTRITION", "CUSTOM"]).default("CUSTOM"),
  icon: z.string().max(8).default("✨"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#6366f1"),
  archived: z.boolean().default(false),
});
export const habitUpdate = habitCreate.partial();
export const habitToggle = z.object({ date: dayKey, done: z.boolean().optional() });

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, "Mindestens 8 Zeichen").max(200),
  timezone: z.string().max(80).optional(),
});

export const settingsUpdate = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  timezone: z.string().max(80).optional(),
});

export { dayKey as dayKeySchema };
