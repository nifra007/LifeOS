# Architektur, Datenmodell & Design-Konzept

## 1. Projektstruktur

```
prisma/
  schema.prisma            Datenmodell (PostgreSQL)
  seed.ts                  Demo-Daten
src/
  auth.ts                  NextAuth (Credentials, JWT-Sessions)
  proxy.ts                 Schutz aller App-Seiten (Next 16: ehem. middleware.ts)
  app/
    layout.tsx             Root: Fonts (Geist), Theme, SWR, Toaster
    globals.css            Design-Tokens (Light/Dark), FullCalendar-Theming
    (auth)/login|register  Anmeldung / Registrierung
    (app)/                 Geschützter Bereich mit AppShell
      page.tsx             Dashboard
      today/               Daily Checklist
      calendar/            Kalender
      review/              Evening Review
      goals/ habits/ recurring/ principles/ quotes/
      analytics/ year/ settings/
    api/                   Route Handlers (REST)
  components/
    ui/                    shadcn/ui-Basiskomponenten (Button, Dialog, Select, …)
    app-shell.tsx          Sidebar, Mobile-Tabbar, Shortcuts
    command-search.tsx     Globale Suche (⌘K)
    morning-modal.tsx      „Good Morning“
    tasks/ calendar/ charts/  Feature-Komponenten
  hooks/                   useToday, useTasks, useEvents, useAutosave
  lib/
    services/              Geschäftslogik (Tasks, Daily, Habits, Analytics, Year, Search)
    recurrence.ts          Fälligkeit wiederkehrender Aufgaben + Termin-Expansion
    dates.ts               dayKey-Helfer (YYYY-MM-DD)
    validators.ts          zod-Schemas für alle Eingaben
    api.ts                 route()-Wrapper, requireUser(), Fehlerbehandlung
    seed-data.ts           Starter-Prinzipien (Dalio) & Zitate
```

## 2. Datenmodell

| Modell | Zweck | Wichtige Felder |
|---|---|---|
| `User` | Konto | email, passwordHash (bcrypt), timezone |
| `Task` | Eintrag der Tagescheckliste | date (dayKey), title, description, category, priority, dueTime, completed, recurringTaskId?, habitId? |
| `RecurringTask` | Wiederholungsregel | frequency (DAILY/WEEKLY/MONTHLY/YEARLY), interval, daysOfWeek[], dayOfMonth, monthOfYear, startDate, endDate, active |
| `RecurringOccurrence` | „Für Tag X bereits erzeugt“ | (recurringTaskId, date) als PK |
| `CalendarEvent` | Termin | start, end, allDay, color, category, recurrence, recurrenceEnd |
| `DailyReview` | Abend-Review | Freitexte, energy/mood/productivity/sleepQuality (1–10), sleepNotes, bowel (Enum), symptoms[] |
| `DailyMetric` | Kennzahlen | water, steps, weight, bodyFat, restingHr |
| `Principle` / `Quote` | Wissensbasis | tags[], favorite, category/author, source |
| `Information` | Sonstiges Wissen | topic (Themengruppe), title, content (Markdown), source, tags[], favorite |
| `DailySelection` | Prinzip & Zitat des Tages | principleId, quoteId, morningSeenAt (Modal 1×/Tag) |
| `Goal` | Ziel | level (YEAR…DAY), status, progress, targetDate, parentId (Hierarchie) |
| `Habit` / `HabitLog` | Gewohnheit / erledigter Tag | category, icon, color / (habitId, date) |
| `YearSummary` | Gespeicherte KI-Auswertung | year, content, model |

**Designentscheidungen**

- **dayKeys statt Timestamps** für tagesbezogene Daten: Ein Tag ist `"2026-12-09"` in der lokalen Zeitzone des
  Nutzers. Dadurch gibt es keine UTC-Verschiebungen („Review landet am Vortag“), und Wochen/Monate lassen sich als
  einfache String-Bereiche abfragen (`date BETWEEN '2026-12-01' AND '2026-12-31'`).
- **Wiederkehrende Aufgaben werden materialisiert** (`ensureDay`): Beim Öffnen eines Tages erzeugt der Server die
  fälligen Instanzen genau einmal. `RecurringOccurrence` verhindert, dass gelöschte oder verschobene Instanzen
  wieder auftauchen; Änderungen an einer Regel räumen offene zukünftige Instanzen auf.
- **Kalender-Wiederholungen werden nicht materialisiert**, sondern im Browser in lokaler Zeit expandiert
  (DST-sicher: „jeden Montag 18:00“ bleibt 18:00 auch nach der Zeitumstellung).
- **Gewohnheiten ↔ Aufgaben:** Eine Aufgabe/Regel kann einer Gewohnheit zugeordnet werden; das Abhaken schreibt
  automatisch ein `HabitLog` → Streaks entstehen ohne Doppelpflege.
- Postgres-Arrays (`tags`, `symptoms`, `daysOfWeek`) halten das Schema schlank.

## 3. Backend-Architektur

```
Browser (SWR) ──fetch──▶ Route Handler (/api/*) ──▶ route()-Wrapper
                                                      ├─ requireUser()   (NextAuth-Session → userId)
                                                      ├─ zod-Validierung (lib/validators.ts)
                                                      └─ Service (lib/services/*) ──▶ Prisma ──▶ PostgreSQL
```

- **REST über Next.js Route Handlers**, ein Ordner pro Ressource (`/api/tasks`, `/api/tasks/[id]`, …).
- `route()` vereinheitlicht Fehler: `HttpError` → Status, `ZodError` → 422 mit Details, sonst 500.
- Jede Abfrage ist über `userId` gescoped; Einzelzugriffe prüfen Eigentum (`findFirst({ id, userId })`).
- Aggregat-Endpunkte für schnelle Seiten: `/api/dashboard` (ein Request für alle Widgets),
  `/api/analytics?days=…`, `/api/year-review?year=…`.
- **Auth:** NextAuth v5, Credentials-Provider (bcrypt), JWT-Sessions (30 Tage). `proxy.ts` leitet nicht
  angemeldete Nutzer auf `/login`; API-Routen antworten mit 401.
- **KI:** `lib/ai.ts` kapselt den OpenAI-Client (Responses API, Standardmodell `gpt-6.2-astra`, über
  `OPENAI_MODEL` änderbar) und übersetzt API-Fehler in verständliche Meldungen.
  - `lib/services/year.ts` sendet alle Reviews des Jahres + Kennzahlen und speichert das Ergebnis in `YearSummary`.
  - `lib/services/import.ts` schickt PDF (als `input_file`), Bilder (als `input_image`) und Text mit einem
    strikten JSON-Schema (Structured Outputs). Wegen Vercels 4,5-MB-Limit pro Request liest der Browser PDFs
    über 4 MB selbst aus (`lib/pdf-text.ts`, pdf.js) und verkleinert große Bilder (`lib/image-resize.ts`). Die Antwort wird mit denselben Zod-Schemas wie die API geprüft, Duplikate und bereits
    vorhandene Tage werden markiert. Gespeichert wird erst nach der Vorschau, in einer Transaktion.

### API-Übersicht

| Methode & Pfad | Beschreibung |
|---|---|
| `GET /api/tasks?date=` · `POST /api/tasks` | Checkliste eines Tages (inkl. fälliger Wiederholungen) · anlegen |
| `PATCH/DELETE /api/tasks/:id` · `POST /api/tasks/:id/duplicate` | ändern (auch abhaken/verschieben) · löschen · duplizieren |
| `GET/POST /api/recurring` · `PATCH/DELETE /api/recurring/:id` | Wiederholungsregeln |
| `GET /api/events?start=&end=` · `POST` · `PATCH/DELETE /api/events/:id` | Termine |
| `GET /api/reviews?date=` · `PUT /api/reviews` · `PUT /api/metrics` | Review + Kennzahlen (Upsert, Teil-Updates) |
| `GET/POST /api/principles` · `/api/quotes` · `/api/information` (+ `/:id`) | Wissensbasis |
| `POST /api/import/analyze` (multipart: `text`, `file`) · `POST /api/import/apply` | KI-Import: Vorschau erzeugen · Auswahl speichern |
| `GET/POST /api/goals` · `PATCH/DELETE /api/goals/:id` | Ziele (zyklensichere Hierarchie) |
| `GET/POST /api/habits` · `POST /api/habits/:id/toggle` | Gewohnheiten + Streaks |
| `GET/POST /api/daily` | Prinzip/Zitat des Tages, Modal gesehen, neu würfeln |
| `GET /api/stats?date=` · `/api/dashboard?date=` · `/api/analytics?days=` | Statistiken |
| `GET/POST /api/year-review?year=` | Jahresrückblick · KI-Zusammenfassung erzeugen |
| `GET /api/search?q=` · `GET /api/export` · `GET/PATCH /api/settings` | Suche · JSON-Export · Profil |

## 4. UI-Design-Konzept

**Leitidee:** ruhig wie Notion, präzise wie Linear, datenklar wie Apple Health, schnell wie Todoist.

- **Farbsystem:** neutrale, leicht kühle Graustufen (OKLCH) für Flächen und Text; **ein** Akzent (Indigo) für
  Interaktion und Fortschritt. Status-Farben (Grün/Orange/Rot) nur für Bedeutung, nie als Dekoration.
  Dark Mode ist eigenständig abgestimmt (nicht invertiert).
- **Typografie:** Geist Sans; Überschriften 24–30 px mit enger Laufweite, UI-Text 13–14 px,
  Zahlen mit `tabular-nums`, Sektions-Labels in kleinen Versalien.
- **Layout:** feste Sidebar (240 px) auf Desktop, Inhaltsbreite max. 1150 px, Karten mit 1 px Rand und sehr
  leichtem Schatten; auf Mobile Topbar + Tabbar (Dashboard, Heute, Kalender, Review, Mehr).
- **Interaktion:** optimistische Updates (Abhaken fühlt sich sofort an), Autosave statt Speichern-Button
  im Review, Quick-Add mit Kürzeln, ⌘K-Palette, Tastaturkürzel, Toasts für Feedback.
- **Datenvisualisierung:** eine Kennzahl pro Chart (Small Multiples statt Doppelachsen), 2-px-Linien,
  zurückhaltendes Raster, Tooltip mit Fadenkreuz, validierte kategoriale Palette (`--chart-1…5`) in
  Hell und Dunkel, Tabellenansicht als barrierearme Alternative.
- **Morgen & Abend als Rituale:** Das „Good Morning“-Modal rahmt den Tag mit einem Prinzip und Zitat;
  ab 18 Uhr erinnert das Dashboard an das Abend-Review.

## 5. Erweiterungsideen

- PWA/Offline-Modus und Push-Erinnerungen (Morgen-Modal, Abend-Review)
- Import aus Apple Health / Google Fit für Schritte, Ruhepuls, Gewicht
- Wochen-Review mit KI (gleiche Pipeline wie Jahresrückblick)
- Drag & Drop-Sortierung der Checkliste (`sortOrder` ist bereits vorhanden)
- Einzelne Vorkommen einer Terminserie bearbeiten (Ausnahmen-Tabelle)
