"use client";
import Link from "next/link";
import { useMemo } from "react";
import useSWR from "swr";
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  DropletsIcon,
  FootprintsIcon,
  HeartPulseIcon,
  MoonStarIcon,
  ScaleIcon,
  TargetIcon,
  ZapIcon,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { PrincipleCard, QuoteCard } from "@/components/daily-cards";
import { ProgressRing } from "@/components/progress-ring";
import { TaskItem } from "@/components/tasks/task-item";
import { TaskDialog } from "@/components/tasks/task-dialog";
import { QuickAdd } from "@/components/tasks/quick-add";
import { TrendChart } from "@/components/charts/charts";
import { HabitRow } from "@/components/habit-row";
import { useToday } from "@/hooks/use-today";
import { useTasks } from "@/hooks/use-tasks";
import { useEvents } from "@/hooks/use-events";
import { fmtLong, greeting } from "@/lib/dates";
import { avg, cn } from "@/lib/utils";
import { GOAL_LEVELS, GOAL_STATUS } from "@/lib/constants";
import type { CompletionStats, DayPoint, GoalT, HabitWithStreak, Metric } from "@/lib/types";

interface DashboardData {
  stats: CompletionStats;
  habits: HabitWithStreak[];
  series: DayPoint[];
  goals: GoalT[];
  hasReview: boolean;
  metric: Metric | null;
  name: string | null;
}

export default function DashboardPage() {
  const today = useToday();
  const { data, mutate } = useSWR<DashboardData>(`/api/dashboard?date=${today}`);
  const { tasks, actions, create, dialog, openNew } = useTasks(today);

  const [start, end] = useMemo(() => {
    const s = new Date();
    s.setHours(0, 0, 0, 0);
    const e = new Date(s);
    e.setDate(e.getDate() + 7);
    return [s, e];
  }, [today]); // eslint-disable-line react-hooks/exhaustive-deps
  const { occurrences } = useEvents(start, end);
  const now = new Date();
  const upcoming = occurrences.filter((o) => o.end >= now).slice(0, 6);

  const open = tasks?.filter((t) => !t.completed).length ?? 0;
  const done = tasks?.filter((t) => t.completed).length ?? 0;
  const total = open + done;
  const rate = total ? Math.round((done / total) * 100) : 0;
  const hour = now.getHours();

  return (
    <>
      <div className="mb-6 flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">{fmtLong(today)}</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {greeting(hour)}
          {data?.name ? `, ${data.name.split(" ")[0]}` : ""}.
        </h1>
      </div>

      {data && !data.hasReview && hour >= 18 && (
        <Link
          href="/review"
          className="mb-5 flex items-center gap-3 rounded-xl border border-violet-500/30 bg-violet-500/5 px-4 py-3 text-sm transition-colors hover:bg-violet-500/10"
        >
          <MoonStarIcon className="size-4 text-violet-500" />
          <span className="flex-1">Zeit für dein Abend-Review – wie war dein Tag?</span>
          <ArrowRightIcon className="size-4 text-muted-foreground" />
        </Link>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {/* Tagesfortschritt */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Tagesfortschritt</CardTitle>
              <CardDescription>Checkliste heute</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex items-center gap-5">
            <ProgressRing value={rate} size={84} stroke={8} />
            <div className="grid flex-1 grid-cols-2 gap-3 text-sm">
              <Stat label="Erledigt" value={done} />
              <Stat label="Offen" value={open} />
              <Stat label="Woche" value={data ? `${data.stats.week.rate}%` : "–"} />
              <Stat label="Monat" value={data ? `${data.stats.month.rate}%` : "–"} />
            </div>
          </CardContent>
        </Card>

        <PrincipleCard date={today} />
        <QuoteCard date={today} />

        {/* Checkliste */}
        <Card className="md:col-span-2 xl:row-span-2">
          <CardHeader>
            <div>
              <CardTitle>Heute</CardTitle>
              <CardDescription>{total ? `${open} offen · ${done} erledigt` : "Noch keine Aufgaben"}</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm" className="-mt-1.5">
              <Link href="/today">
                Alle <ArrowRightIcon />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <QuickAdd onAdd={create} onOpenDetails={openNew} />
            <div className="-mx-2.5 flex flex-col">
              {!tasks ? (
                <Skeleton className="m-2 h-24" />
              ) : (
                tasks.slice(0, 10).map((t) => <TaskItem key={t.id} task={t} compact {...actions} />)
              )}
              {tasks && tasks.length > 10 && (
                <Link href="/today" className="px-2.5 py-2 text-xs text-muted-foreground hover:text-foreground">
                  + {tasks.length - 10} weitere
                </Link>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Termine */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Nächste Termine</CardTitle>
              <CardDescription>Die nächsten 7 Tage</CardDescription>
            </div>
            <Button asChild variant="ghost" size="icon-sm" className="-mt-1.5">
              <Link href="/calendar" aria-label="Kalender öffnen">
                <CalendarDaysIcon />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {upcoming.length === 0 && <p className="text-sm text-muted-foreground">Keine anstehenden Termine.</p>}
            {upcoming.map((o) => {
              const isToday = o.start.toDateString() === now.toDateString();
              return (
                <div key={o.key} className="flex items-center gap-3">
                  <div className="h-8 w-1 rounded-full" style={{ background: o.event.color }} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{o.event.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {isToday ? "Heute" : o.start.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" })}
                      {!o.event.allDay && ` · ${o.start.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`}
                      {o.event.allDay && " · ganztägig"}
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Energieverlauf */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-1.5">
                <ZapIcon className="size-3.5 text-[var(--chart-1)]" /> Energieverlauf
              </CardTitle>
              <CardDescription>
                Letzte 14 Tage · Ø {data ? avg(data.series.map((p) => p.energy)) ?? "–" : "–"}
              </CardDescription>
            </div>
            <Button asChild variant="ghost" size="icon-sm" className="-mt-1.5">
              <Link href="/analytics" aria-label="Analytics öffnen">
                <ArrowRightIcon />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {data ? <TrendChart data={data.series} dataKey="energy" domain={[0, 10]} ticks={[0, 5, 10]} height={140} /> : <Skeleton className="h-[140px]" />}
          </CardContent>
        </Card>

        {/* Streaks */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Aktuelle Streaks</CardTitle>
              <CardDescription>Heute abhaken hält die Serie am Leben</CardDescription>
            </div>
            <Button asChild variant="ghost" size="icon-sm" className="-mt-1.5">
              <Link href="/habits" aria-label="Gewohnheiten öffnen">
                <ArrowRightIcon />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            {data?.habits.length === 0 && <p className="text-sm text-muted-foreground">Noch keine Gewohnheiten.</p>}
            {data?.habits.map((h) => <HabitRow key={h.id} habit={h} date={today} onChange={() => mutate()} compact />)}
          </CardContent>
        </Card>

        {/* Ziele */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-1.5">
                <TargetIcon className="size-3.5 text-primary" /> Offene Ziele
              </CardTitle>
              <CardDescription>Nach Zieltermin</CardDescription>
            </div>
            <Button asChild variant="ghost" size="icon-sm" className="-mt-1.5">
              <Link href="/goals" aria-label="Ziele öffnen">
                <ArrowRightIcon />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-3.5">
            {data?.goals.length === 0 && <p className="text-sm text-muted-foreground">Keine offenen Ziele.</p>}
            {data?.goals.map((g) => (
              <div key={g.id}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{g.title}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{g.progress}%</span>
                </div>
                <Progress value={g.progress} />
                <div className="mt-1 flex gap-2 text-[11px] text-muted-foreground">
                  <span>{GOAL_LEVELS[g.level].replace("ziele", "ziel")}</span>
                  <span className={cn("rounded px-1", GOAL_STATUS[g.status].className)}>{GOAL_STATUS[g.status].label}</span>
                  {g.targetDate && <span>bis {g.targetDate.split("-").reverse().join(".")}</span>}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Kennzahlen */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Kennzahlen heute</CardTitle>
              <CardDescription>Im Abend-Review erfassen</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <MetricTile icon={DropletsIcon} label="Wasser" value={data?.metric?.water} unit="l" />
            <MetricTile icon={FootprintsIcon} label="Schritte" value={data?.metric?.steps?.toLocaleString("de-DE")} />
            <MetricTile icon={ScaleIcon} label="Gewicht" value={data?.metric?.weight} unit="kg" />
            <MetricTile icon={HeartPulseIcon} label="Ruhepuls" value={data?.metric?.restingHr} unit="bpm" />
          </CardContent>
        </Card>
      </div>

      <TaskDialog {...dialog} />
    </>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-lg font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function MetricTile({ icon: Icon, label, value, unit }: { icon: React.ElementType; label: string; value?: React.ReactNode; unit?: string }) {
  return (
    <Link href="/review" className="rounded-lg border bg-muted/30 px-3 py-2.5 transition-colors hover:bg-accent/60">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" /> {label}
      </div>
      <div className="mt-1 text-lg font-semibold tabular-nums">
        {value ?? "–"}
        {value != null && unit && <span className="ml-0.5 text-xs font-normal text-muted-foreground">{unit}</span>}
      </div>
    </Link>
  );
}
