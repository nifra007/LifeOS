# Life OS

Persönliches **Life Management System**, **Daily Performance Tracker** und **Ziele-Dashboard** –
mit Prinzipien (Schwerpunkt Ray Dalio), Zitaten, Informationen, Gewohnheiten, Kalender, Abend-Review,
Analytics, KI-Import aus PDF, Screenshots oder Text und einem KI-gestützten Jahresrückblick.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui-Komponenten (Radix) ·
Prisma 6 · PostgreSQL · NextAuth (Auth.js v5) · Recharts · FullCalendar · OpenAI API

---

## Schnellstart (lokal)

```bash
npm install                 # installiert Abhängigkeiten + generiert den Prisma-Client
cp .env.example .env        # AUTH_SECRET setzen: openssl rand -base64 32
docker compose up -d        # PostgreSQL starten (oder Supabase-URLs in .env eintragen)
npm run db:deploy           # Migrationen anwenden
npm run db:seed             # optional: Demo-Daten (150 Tage Historie)
npm run dev                 # http://localhost:3000
```

Demo-Login nach dem Seed: **demo@lifeos.app / demo1234**.
Neue Konten bekommen automatisch eine Starter-Bibliothek (Dalio-Prinzipien, Zitate, 4 Gewohnheiten).

Für die **KI-Zusammenfassung** im Jahresrückblick `OPENAI_API_KEY` setzen
(Modell: `gpt-6.2-astra`, änderbar über `OPENAI_MODEL`). Ohne Key funktioniert alles andere normal.

| Script | Zweck |
|---|---|
| `npm run dev` / `build` / `start` | Entwicklung / Produktions-Build / Start |
| `npm run db:migrate -- --name x` | Nach Schemaänderung neue Migration erzeugen |
| `npm run db:deploy` | Migrationen anwenden |
| `npm run db:seed` | Demo-Nutzer + Beispieldaten (nicht in Produktion) |
| `npm run db:studio` | Prisma Studio |
| `npm run typecheck` / `lint` | Qualitätschecks |

## Deployment auf Vercel

1. Projekt auf [vercel.com](https://vercel.com) aus dem GitHub-Repo importieren (Framework: Next.js, sonst nichts ändern).
2. Auf [supabase.com](https://supabase.com) ein Projekt anlegen (Region Frankfurt, `eu-central-1`).
   Unter **Connect → ORMs → Prisma** stehen die beiden Connection-Strings.
3. In Vercel unter **Settings → Environment Variables** eintragen:
   - `DATABASE_URL`: Transaction Pooler (Port 6543, mit `?pgbouncer=true`)
   - `DIRECT_URL`: Session Pooler (Port 5432). Nicht die „Direct connection“, die ist nur über IPv6 erreichbar.
   - `AUTH_SECRET` (neuer Zufallswert), `ALLOW_REGISTRATION=true`, optional `OPENAI_API_KEY`
   Die Variablen der Supabase-Vercel-Integration (`POSTGRES_PRISMA_URL` …) werden nicht verwendet.
4. **Deploy**. Der Build (`vercel-build`) führt `prisma migrate deploy` aus, legt die Tabellen an und
   aktiviert Row Level Security, damit die Supabase-Data-API sie nicht öffentlich ausliefert.
5. Unter `/register` das eigene Konto anlegen, dann `ALLOW_REGISTRATION=false` setzen und neu deployen.

Die Funktionen laufen in Frankfurt (`vercel.json`), nah an der Datenbank. Jeder Push auf `main` deployt automatisch.

---

## Funktionen

| Bereich | Was es kann |
|---|---|
| **Dashboard** | Begrüßung, Tagesfortschritt (Ring + Woche/Monat), Principle & Quote of the Day (neu würfelbar), Checkliste mit Quick-Add, nächste Termine, Energieverlauf (14 Tage), Streaks zum Abhaken, offene Ziele, Tageskennzahlen, Abend-Review-Hinweis ab 18 Uhr |
| **Good-Morning-Modal** | Erscheint **einmal pro Kalendertag** (serverseitig gespeichert, gerätübergreifend) mit Prinzip & Zitat und „Start My Day“ |
| **Daily Checklist** | Pro Tag eigene Liste; Titel, Beschreibung, Kategorie, Priorität (P1–P4), Uhrzeit; abhaken, bearbeiten, löschen, duplizieren, verschieben (morgen / +1 Woche / Datum); Quick-Add mit Kürzeln `!1` und `#Kategorie`; Erfüllungsquote Tag/Woche/Monat/Jahr |
| **Wiederholungen** | Daily / Weekly (Wochentage) / Monthly (Tag, Monatsende-sicher) / Yearly, mit Intervall („alle 2 Wochen“), Start/Ende, Aktiv-Schalter, optional verknüpft mit einer Gewohnheit. Fällige Aufgaben landen automatisch in der Checkliste |
| **Kalender** | Tag / Woche / Monat (FullCalendar), Termine mit Zeit, Beschreibung, Farbe, Kategorie, ganztägig, Wiederholung (täglich…jährlich, optional bis Datum), Drag & Drop / Resize, Klick zum Anlegen |
| **Evening Review** | Aktivitäten, Ernährung, Lernen, Gedanken (Freitext), Energie/Stimmung/Produktivität/Schlaf (1–10), Schlaf-Notizen, Stuhlgang (6 Optionen + Notiz), Symptome (Mehrfachauswahl + Freitext), Kennzahlen (Wasser, Schritte, Gewicht, Körperfett, Ruhepuls) – **Autosave** |
| **Prinzipien** | CRUD, Kategorie, Tags, Quelle, Favoriten, Suche, Filter (Kategorie/Tag) |
| **Zitate** | CRUD, Autor, Quelle, Tags, Favoriten, Suche, Filter (Autor/Tag) |
| **Informationen** | Wissen, das weder Prinzip noch Zitat ist (z. B. Ernährung), nach Themengruppen sortiert; CRUD, Markdown, Tags, Favoriten, Suche, Filter (Thema/Tag) |
| **KI-Import** | PDF hochladen (größer als 4 MB: Text wird im Browser ausgelesen), Screenshots einfügen (Strg+V) und/oder Text eingeben → die KI sortiert Prinzipien, Zitate, Performance-Tracking pro Tag (inkl. Schlaf) und Informationen. Vorschau mit Häkchen, Duplikate sind abgewählt; Bewertungen/Kennzahlen ersetzen, Texte werden ergänzt. Auch über Einstellungen → Daten erreichbar |
| **Ziele** | Jahres-, Quartals-, Monats-, Wochen-, Tagesziele; Status, Fortschritt (Slider), Zieltermin; Zielhierarchie als Baum (zyklensicher), Ebenen-Übersicht |
| **Gewohnheiten** | Streaks (aktuell, Bestwert, 30-Tage-Quote), Heatmap der letzten 17 Wochen (klickbar), Kategorien Lesen/Lernen/Sport/Ernährung/Eigene |
| **Analytics** | 7/30/90/365 Tage: Energie, Stimmung, Produktivität, Schlaf, Checklisten-Erfüllung, Gewohnheiten, Schritte, Gewicht; Vergleich zum Vorzeitraum; Korrelationen (z. B. Schlaf → Energie); Tabellenansicht |
| **Jahresrückblick** | Durchschnittswerte, Monatsverlauf, häufigste Aktivitäten, meist erledigte Aufgaben, beste/schwierigste Tage, Lern-Highlights, Erkenntnisse, Jahresziele + **KI-Zusammenfassung** („Was lief gut? Wo gibt es Potenzial? Welche Muster fallen auf?“) |
| **Globale Suche** | `⌘K` / `Strg+K` / `/` – über Aufgaben, Wiederholungen, Reviews, Ziele, Prinzipien, Zitate, Informationen, Termine + Navigation |
| **Sonstiges** | Dark/Light/System, Mobile-Tabbar, Tastaturkürzel (`g d`, `g t`, `g k`, `g r`, `g z`, `g a`), JSON-Export, Zeitzone |

Details zu Architektur, Datenmodell und Design: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.
