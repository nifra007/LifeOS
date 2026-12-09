# Life OS – Hinweise für Claude Code

Persönliches Life-Management-System: Next.js 16 (App Router, `src/`), React 19, TypeScript, Tailwind 4,
Prisma 6 + PostgreSQL, Auth.js v5 (Credentials, JWT), SWR, Recharts, FullCalendar. UI-Texte auf Deutsch.
Deployment: Vercel (Region `fra1`) + Supabase Postgres (über Prisma, nicht über supabase-js). KI: OpenAI. Architektur: `docs/ARCHITECTURE.md`.

## Befehle
- `npm run dev` – Entwicklung (http://localhost:3000)
- `npm run typecheck` und `npm run lint` – vor jedem Commit ausführen
- `npm run build` – Produktions-Build lokal prüfen
- `npm run db:migrate -- --name <name>` – nach Änderungen an `prisma/schema.prisma` eine Migration erzeugen und committen
- `npm run db:deploy` – Migrationen anwenden (macht Vercel beim Build über `vercel-build` automatisch)
- `npm run db:seed` – Demo-Nutzer `demo@lifeos.app` / `demo1234` mit 150 Tagen Beispieldaten. Nie gegen die Produktionsdatenbank ausführen.

## Konventionen
- Next.js 16: `src/proxy.ts` statt `middleware.ts`; Route-`params` sind Promises; `cacheComponents` ist aktiv,
  daher braucht `new Date()` in Client-Komponenten eine `<Suspense>`-Grenze.
- Tagesbezogene Daten werden über `dayKey`-Strings (`YYYY-MM-DD`) in der Zeitzone des Nutzers adressiert
  (`src/lib/dates.ts`). Der Server läuft auf Vercel in UTC: serverseitig immer `todayKey(user.timezone)`,
  nie `new Date()` für „heute“ verwenden.
- API-Routen nutzen `route()`, `requireUser()` und `parseBody()` aus `src/lib/api.ts`; Eingaben werden mit
  Zod-Schemas aus `src/lib/validators.ts` geprüft. Geschäftslogik liegt in `src/lib/services/`.
- UI-Komponenten im shadcn/ui-Stil liegen in `src/components/ui/` (auf dem `radix-ui`-Paket).
- Schemaänderungen immer als Migration (`prisma/migrations/`), nicht mit `prisma db push`.
