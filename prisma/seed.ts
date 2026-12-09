/**
 * Demo-Daten: `npm run db:seed`
 * Login: demo@lifeos.app / demo1234
 */
import { PrismaClient, type BowelMovement, type Priority } from "@prisma/client";
import bcrypt from "bcryptjs";
import { STARTER_PRINCIPLES, STARTER_QUOTES } from "../src/lib/seed-data";
import { addDays, todayKey } from "../src/lib/dates";
import { isDueOn } from "../src/lib/recurrence";

const prisma = new PrismaClient();
const TZ = "Europe/Berlin";
const DAYS = 150;

// Deterministischer Zufall, damit die Demo reproduzierbar ist
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T,>(a: readonly T[]) => a[Math.floor(rand() * a.length)];
const clamp = (v: number) => Math.max(1, Math.min(10, Math.round(v)));

const ACTIVITIES = [
  "Gym – Push Day, danach Spaziergang",
  "Deep-Work-Block am Projekt, Meeting mit dem Team",
  "Spanisch geübt, Wocheneinkauf erledigt",
  "Joggen 5 km, Kläranlagen recherchiert",
  "Lange Arbeitssession, abends gelesen",
  "Freunde getroffen, Kochen ausprobiert",
  "Gym – Pull Day, Finanzen sortiert",
  "Uni-Vorlesung, Bibliothek, Lerngruppe",
  "Wanderung am Wochenende, Fotos sortiert",
  "Arzttermin, danach Homeoffice",
];
const NUTRITION = [
  "Haferflocken, Hähnchen mit Reis, Salat",
  "Rührei, Bowl mit Lachs, Joghurt",
  "Müsli, Pasta, Gemüsepfanne",
  "Smoothie, Döner (Cheat), Obst",
  "Quark mit Beeren, Linsencurry, Nüsse",
];
const LEARNING = [
  "Second-Order-Thinking: Konsequenzen zweiter Ordnung bewusst durchspielen.",
  "Spanisch: Subjuntivo nach 'espero que'.",
  "Wie Kläranlagen Phosphor über Fällmittel entfernen.",
  "Principles: Glaubwürdigkeitsgewichtete Entscheidungen im Team.",
  "Progressive Overload braucht Schlaf und Protein – nicht nur Volumen.",
  "Zinseszins-Effekt bei ETF-Sparplänen über 20 Jahre.",
  "Deep Work: Fokusblöcke von 90 Minuten funktionieren am besten morgens.",
];
const THOUGHTS = [
  "Wenn ich vor 23 Uhr schlafe, ist der nächste Tag deutlich besser.",
  "Pain + Reflection = Progress – der schwierige Call heute hat sich gelohnt.",
  "Zu viele Kleinigkeiten auf der Liste – lieber 3 wichtige Dinge.",
  "Social Media am Morgen killt meinen Fokus.",
  "Dankbar für das Gespräch mit meiner Familie.",
  "Ich unterschätze regelmäßig, wie lange Aufgaben dauern.",
];

async function main() {
  const email = "demo@lifeos.app";
  await prisma.user.deleteMany({ where: { email } });
  const today = todayKey(TZ);

  const user = await prisma.user.create({
    data: {
      email,
      name: "Demo Nutzer",
      timezone: TZ,
      passwordHash: await bcrypt.hash("demo1234", 12),
      principles: { create: STARTER_PRINCIPLES.map((p, i) => ({ ...p, favorite: i < 3 })) },
      quotes: { create: STARTER_QUOTES.map((q, i) => ({ ...q, favorite: i < 2 })) },
    },
  });
  const uid = user.id;

  const habitDefs = [
    { name: "Lesen", category: "READING", icon: "📚", color: "#3b82f6", p: 0.75 },
    { name: "Spanisch lernen", category: "LEARNING", icon: "🧠", color: "#8b5cf6", p: 0.65 },
    { name: "Sport", category: "SPORT", icon: "🏋️", color: "#f97316", p: 0.6 },
    { name: "Gesunde Ernährung", category: "NUTRITION", icon: "🥗", color: "#22c55e", p: 0.7 },
    { name: "Meditation", category: "CUSTOM", icon: "🧘", color: "#14b8a6", p: 0.5 },
  ] as const;
  const habits = [];
  for (const [i, h] of habitDefs.entries()) {
    habits.push(
      await prisma.habit.create({
        data: { userId: uid, name: h.name, category: h.category, icon: h.icon, color: h.color, sortOrder: i },
      }),
    );
  }

  const start = addDays(today, -DAYS);
  const recurringDefs = [
    { title: "Kreatin nehmen", category: "Gesundheit", frequency: "DAILY", priority: "LOW", dueTime: "08:00" },
    { title: "3 Liter trinken", category: "Gesundheit", frequency: "DAILY", priority: "MEDIUM" },
    { title: "10 Seiten lesen", category: "Lernen", frequency: "DAILY", priority: "MEDIUM", habitId: habits[0].id },
    { title: "Spanisch lernen (20 min)", category: "Lernen", frequency: "DAILY", priority: "HIGH", habitId: habits[1].id },
    { title: "Workout", category: "Sport", frequency: "WEEKLY", daysOfWeek: [1, 3, 5], priority: "HIGH", dueTime: "18:00", habitId: habits[2].id },
    { title: "Zimmer reinigen", category: "Haushalt", frequency: "WEEKLY", daysOfWeek: [6], priority: "MEDIUM" },
    { title: "Wochenauswertung", category: "Persönlich", frequency: "WEEKLY", daysOfWeek: [0], priority: "HIGH", dueTime: "19:00" },
    { title: "Finanzen prüfen", category: "Finanzen", frequency: "MONTHLY", dayOfMonth: 1, priority: "HIGH" },
    { title: "Blutdruck messen", category: "Gesundheit", frequency: "MONTHLY", dayOfMonth: 15, priority: "MEDIUM" },
    { title: "Steuererklärung", category: "Finanzen", frequency: "YEARLY", monthOfYear: 5, dayOfMonth: 31, priority: "URGENT" },
    { title: "Gesundheitscheck", category: "Gesundheit", frequency: "YEARLY", monthOfYear: 10, dayOfMonth: 1, priority: "HIGH" },
  ] as const;
  const rules = [];
  for (const r of recurringDefs) {
    rules.push(
      await prisma.recurringTask.create({
        data: {
          userId: uid,
          title: r.title,
          category: r.category,
          frequency: r.frequency,
          priority: r.priority as Priority,
          dueTime: "dueTime" in r ? r.dueTime : null,
          daysOfWeek: "daysOfWeek" in r ? [...r.daysOfWeek] : [],
          dayOfMonth: "dayOfMonth" in r ? r.dayOfMonth : null,
          monthOfYear: "monthOfYear" in r ? r.monthOfYear : null,
          habitId: "habitId" in r ? r.habitId : null,
          startDate: start,
        },
      }),
    );
  }

  // Historie: Reviews, Tasks, Metriken, Habit-Logs
  const extraTasks = ["Kläranlagen recherchieren", "E-Mails abarbeiten", "Projekt-Konzept schreiben", "Arzt anrufen", "Einkauf", "Präsentation vorbereiten"];
  let weight = 82.5;
  for (let i = DAYS; i >= 1; i--) {
    const date = addDays(today, -i);
    const sleep = clamp(6.5 + (rand() - 0.5) * 4);
    const energy = clamp(sleep * 0.6 + 2 + (rand() - 0.5) * 3);
    const mood = clamp(energy * 0.5 + 3 + (rand() - 0.5) * 3);
    const productivity = clamp(energy * 0.7 + 1.5 + (rand() - 0.5) * 3);
    const completionP = 0.45 + productivity * 0.05;

    const due = rules.filter((r) => isDueOn(r, date));
    const tasks = [
      ...due.map((r) => ({
        title: r.title,
        category: r.category,
        priority: r.priority,
        dueTime: r.dueTime,
        recurringTaskId: r.id,
        habitId: r.habitId,
      })),
      ...Array.from({ length: Math.floor(rand() * 3) }, () => ({
        title: pick(extraTasks),
        category: "Allgemein",
        priority: pick(["LOW", "MEDIUM", "HIGH"] as const) as Priority,
        dueTime: null,
        recurringTaskId: null,
        habitId: null,
      })),
    ];
    for (const [idx, t] of tasks.entries()) {
      const completed = rand() < completionP;
      await prisma.task.create({
        data: { ...t, userId: uid, date, completed, completedAt: completed ? new Date() : null, sortOrder: idx },
      });
      if (completed && t.habitId) {
        await prisma.habitLog.upsert({
          where: { habitId_date: { habitId: t.habitId, date } },
          create: { habitId: t.habitId, date },
          update: {},
        });
      }
    }
    if (due.length) {
      await prisma.recurringOccurrence.createMany({ data: due.map((r) => ({ recurringTaskId: r.id, date })), skipDuplicates: true });
    }
    for (const [hi, h] of habitDefs.entries()) {
      // Neuere Tage etwas konsistenter → aktive Streaks
      const p = i < 12 ? Math.min(0.95, h.p + 0.25) : h.p;
      if (hi >= 3 && rand() < p) {
        await prisma.habitLog.upsert({
          where: { habitId_date: { habitId: habits[hi].id, date } },
          create: { habitId: habits[hi].id, date },
          update: {},
        });
      }
    }

    if (rand() < 0.85) {
      const symptoms = rand() < 0.2 ? [pick(["Kopfschmerzen", "Blähungen", "Müdigkeit", "Muskelkater"])] : [];
      await prisma.dailyReview.create({
        data: {
          userId: uid,
          date,
          activities: pick(ACTIVITIES),
          nutrition: pick(NUTRITION),
          learning: rand() < 0.7 ? pick(LEARNING) : null,
          thoughts: rand() < 0.6 ? pick(THOUGHTS) : null,
          energy,
          mood,
          productivity,
          sleepQuality: sleep,
          bowel: pick(["NORMAL", "NORMAL", "NORMAL", "VERY_GOOD", "CONSTIPATION", "NONE"] as const) as BowelMovement,
          symptoms,
        },
      });
    }
    weight += (rand() - 0.55) * 0.3;
    await prisma.dailyMetric.create({
      data: {
        userId: uid,
        date,
        water: Math.round((1.6 + rand() * 1.8) * 10) / 10,
        steps: Math.round(4000 + rand() * 9000),
        weight: i % 2 === 0 ? Math.round(weight * 10) / 10 : null,
        bodyFat: i % 7 === 0 ? Math.round((17 + rand()) * 10) / 10 : null,
        restingHr: Math.round(54 + rand() * 10),
      },
    });
  }

  // Heute: ein paar Einzelaufgaben
  await prisma.task.createMany({
    data: [
      { userId: uid, date: today, title: "Kläranlagen recherchieren", category: "Projekte", priority: "HIGH", description: "Verfahren der 4. Reinigungsstufe vergleichen" },
      { userId: uid, date: today, title: "Wochenplanung überarbeiten", category: "Persönlich", priority: "MEDIUM", dueTime: "20:00" },
    ],
  });

  // Kalender
  const at = (dayOffset: number, h: number, m = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    d.setHours(h, m, 0, 0);
    return d;
  };
  const monday = (() => {
    const d = new Date();
    const diff = (d.getDay() + 6) % 7;
    return -diff;
  })();
  await prisma.calendarEvent.createMany({
    data: [
      { userId: uid, title: "Gym", category: "Gym", color: "#f97316", start: at(monday - 21, 18), end: at(monday - 21, 19, 30), recurrence: "WEEKLY" },
      { userId: uid, title: "Gym", category: "Gym", color: "#f97316", start: at(monday - 19, 18), end: at(monday - 19, 19, 30), recurrence: "WEEKLY" },
      { userId: uid, title: "Gym", category: "Gym", color: "#f97316", start: at(monday - 17, 18), end: at(monday - 17, 19, 30), recurrence: "WEEKLY" },
      { userId: uid, title: "Arbeit", category: "Arbeit", color: "#3b82f6", start: at(monday - 21, 9), end: at(monday - 21, 13), recurrence: "WEEKLY" },
      { userId: uid, title: "Arbeit", category: "Arbeit", color: "#3b82f6", start: at(monday - 18, 9), end: at(monday - 18, 17), recurrence: "WEEKLY" },
      { userId: uid, title: "Vorlesung Umwelttechnik", category: "Studium", color: "#14b8a6", start: at(monday - 20, 10), end: at(monday - 20, 11, 30), recurrence: "WEEKLY" },
      { userId: uid, title: "Zahnarzt", category: "Arzttermin", color: "#ef4444", start: at(3, 8, 30), end: at(3, 9, 15), description: "Kontrolle + Reinigung" },
      { userId: uid, title: "Monatsreview & Finanzen", category: "Privat", color: "#6366f1", start: at(-20, 0), end: at(-19, 0), allDay: true, recurrence: "MONTHLY" },
    ],
  });

  // Ziele mit Hierarchie
  const year = today.slice(0, 4);
  const y1 = await prisma.goal.create({
    data: { userId: uid, level: "YEAR", title: "Körperlich in Topform", description: "Stärker, fitter, gesünder – messbar.", status: "IN_PROGRESS", progress: 62, targetDate: `${year}-12-31` },
  });
  const y2 = await prisma.goal.create({
    data: { userId: uid, level: "YEAR", title: "Spanisch auf B1-Niveau", status: "IN_PROGRESS", progress: 48, targetDate: `${year}-12-31` },
  });
  const q1 = await prisma.goal.create({
    data: { userId: uid, level: "QUARTER", parentId: y1.id, title: "Bankdrücken 100 kg", status: "IN_PROGRESS", progress: 80, targetDate: `${year}-12-31` },
  });
  const q2 = await prisma.goal.create({
    data: { userId: uid, level: "QUARTER", parentId: y2.id, title: "A2-Kurs abschließen", status: "IN_PROGRESS", progress: 70, targetDate: `${year}-12-20` },
  });
  const m1 = await prisma.goal.create({
    data: { userId: uid, level: "MONTH", parentId: q2.id, title: "30 Lektionen in der App", status: "IN_PROGRESS", progress: 40, targetDate: addDays(today, 20) },
  });
  await prisma.goal.createMany({
    data: [
      { userId: uid, level: "MONTH", parentId: q1.id, title: "12 Trainingseinheiten", status: "IN_PROGRESS", progress: 50, targetDate: addDays(today, 20) },
      { userId: uid, level: "WEEK", parentId: m1.id, title: "5 Lektionen diese Woche", status: "IN_PROGRESS", progress: 60, targetDate: addDays(today, 4) },
      { userId: uid, level: "DAY", title: "Konzept Kläranlage fertig", status: "NOT_STARTED", progress: 0, targetDate: today },
      { userId: uid, level: "YEAR", title: "Notgroschen: 6 Monatsausgaben", status: "COMPLETED", progress: 100, targetDate: `${year}-09-30` },
    ],
  });

  console.log(`✔ Demo-Nutzer angelegt: ${email} / demo1234 (heute = ${today})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
