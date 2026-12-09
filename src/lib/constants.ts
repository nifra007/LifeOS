export const TASK_CATEGORIES = [
  "Allgemein",
  "Gesundheit",
  "Sport",
  "Lernen",
  "Arbeit",
  "Studium",
  "Finanzen",
  "Haushalt",
  "Persönlich",
  "Projekte",
] as const;

export const PRIORITIES = {
  URGENT: { label: "Dringend", short: "P1", className: "text-red-600 dark:text-red-400 bg-red-500/10 border-transparent" },
  HIGH: { label: "Hoch", short: "P2", className: "text-orange-600 dark:text-orange-400 bg-orange-500/10 border-transparent" },
  MEDIUM: { label: "Mittel", short: "P3", className: "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-transparent" },
  LOW: { label: "Niedrig", short: "P4", className: "text-muted-foreground bg-muted border-transparent" },
} as const;
export type PriorityKey = keyof typeof PRIORITIES;
export const PRIORITY_ORDER: Record<PriorityKey, number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

export const FREQUENCIES = {
  DAILY: "Täglich",
  WEEKLY: "Wöchentlich",
  MONTHLY: "Monatlich",
  YEARLY: "Jährlich",
} as const;

export const RECURRENCES = {
  NONE: "Keine Wiederholung",
  DAILY: "Täglich",
  WEEKLY: "Wöchentlich",
  MONTHLY: "Monatlich",
  YEARLY: "Jährlich",
} as const;

export const EVENT_CATEGORIES = ["Allgemein", "Gym", "Arbeit", "Studium", "Arzttermin", "Privat", "Sozial"] as const;

export const EVENT_COLORS = [
  { name: "Indigo", value: "#6366f1" },
  { name: "Blau", value: "#3b82f6" },
  { name: "Türkis", value: "#14b8a6" },
  { name: "Grün", value: "#22c55e" },
  { name: "Gelb", value: "#eab308" },
  { name: "Orange", value: "#f97316" },
  { name: "Rot", value: "#ef4444" },
  { name: "Pink", value: "#ec4899" },
  { name: "Grau", value: "#64748b" },
] as const;

export const BOWEL_OPTIONS = {
  NONE: "Keine Entleerung",
  NORMAL: "Normal",
  VERY_GOOD: "Sehr gut",
  DIARRHEA: "Durchfall",
  CONSTIPATION: "Verstopfung",
  MULTIPLE: "Mehrfach",
} as const;

export const SYMPTOMS = ["Kopfschmerzen", "Blähungen", "Bauchschmerzen", "Müdigkeit", "Muskelkater"] as const;

export const GOAL_LEVELS = {
  YEAR: "Jahresziele",
  QUARTER: "Quartalsziele",
  MONTH: "Monatsziele",
  WEEK: "Wochenziele",
  DAY: "Tagesziele",
} as const;
export const GOAL_LEVEL_ORDER = ["YEAR", "QUARTER", "MONTH", "WEEK", "DAY"] as const;
export type GoalLevelKey = (typeof GOAL_LEVEL_ORDER)[number];

export const GOAL_STATUS = {
  NOT_STARTED: { label: "Nicht begonnen", className: "bg-muted text-muted-foreground" },
  IN_PROGRESS: { label: "In Arbeit", className: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
  COMPLETED: { label: "Erreicht", className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  ON_HOLD: { label: "Pausiert", className: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  ABANDONED: { label: "Verworfen", className: "bg-red-500/10 text-red-600 dark:text-red-400" },
} as const;
export type GoalStatusKey = keyof typeof GOAL_STATUS;

export const HABIT_CATEGORIES = {
  READING: { label: "Lesen", icon: "📚" },
  LEARNING: { label: "Lernen", icon: "🧠" },
  SPORT: { label: "Sport", icon: "🏋️" },
  NUTRITION: { label: "Ernährung", icon: "🥗" },
  CUSTOM: { label: "Eigene", icon: "✨" },
} as const;
export type HabitCategoryKey = keyof typeof HABIT_CATEGORIES;

export const PRINCIPLE_CATEGORIES = ["Leben", "Arbeit", "Entscheidungen", "Beziehungen", "Gesundheit", "Lernen", "Mindset"] as const;
