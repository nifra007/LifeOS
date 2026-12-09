"use client";
import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { BrainIcon, ChevronLeftIcon, ChevronRightIcon, LightbulbIcon, LoaderIcon, SparklesIcon, ThumbsDownIcon, ThumbsUpIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Markdown } from "@/components/markdown";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/client";
import { fmtMed } from "@/lib/dates";
import type { Summary } from "@/lib/types";

interface DayCard {
  date: string;
  score: number;
  mood: number | null;
  energy: number | null;
  productivity: number | null;
  note: string | null;
}
interface YearData {
  year: number;
  summary: Summary;
  reviewCount: number;
  months: (Summary & { month: number })[];
  topActivities: { term: string; count: number }[];
  topTasks: { title: string; count: number }[];
  bestDays: DayCard[];
  worstDays: DayCard[];
  learningHighlights: { date: string; text: string }[];
  insights: { date: string; text: string }[];
  yearGoals: { id: string; title: string; progress: number; status: string }[];
  ai: { content: string; createdAt: string; model: string } | null;
}

const MONTHS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

export default function YearReviewPage() {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const { data, mutate } = useSWR<YearData>(`/api/year-review?year=${year}`);
  const [generating, setGenerating] = useState(false);

  const generate = async () => {
    setGenerating(true);
    try {
      const res = await fetch(`/api/year-review?year=${year}`, { method: "POST" });
      const body = await res.json();
      if (!res.ok) throw new ApiError(res.status, body.error ?? "Fehler");
      mutate(data ? { ...data, ai: body } : data, { revalidate: false });
      toast.success("KI-Zusammenfassung erstellt");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Fehler");
    } finally {
      setGenerating(false);
    }
  };

  const s = data?.summary;
  const maxTerm = Math.max(1, ...(data?.topActivities.map((t) => t.count) ?? [1]));

  return (
    <>
      <PageHeader
        title={`Jahresrückblick ${year}`}
        description={data ? `${data.reviewCount} Tagesreviews ausgewertet` : "Lade…"}
        actions={
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon-sm" onClick={() => setYear(year - 1)} aria-label="Vorjahr">
              <ChevronLeftIcon />
            </Button>
            <span className="w-14 text-center text-sm font-semibold tabular-nums">{year}</span>
            <Button variant="outline" size="icon-sm" onClick={() => setYear(year + 1)} disabled={year >= new Date().getFullYear()} aria-label="Folgejahr">
              <ChevronRightIcon />
            </Button>
          </div>
        }
      />

      {!data ? (
        <Skeleton className="h-96" />
      ) : (
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Stat label="Ø Stimmung" value={s?.mood} />
            <Stat label="Ø Energie" value={s?.energy} />
            <Stat label="Ø Schlaf" value={s?.sleepQuality} />
            <Stat label="Ø Produktivität" value={s?.productivity} />
            <Stat label="Checklisten-Quote" value={s?.completion} unit="%" />
          </div>

          {/* KI */}
          <Card className="relative overflow-hidden">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-violet-500/10 to-transparent" />
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-1.5">
                  <SparklesIcon className="size-4 text-violet-500" /> KI-Zusammenfassung
                </CardTitle>
                <CardDescription>
                  Was lief gut? Wo gibt es Potenzial? Welche Muster fallen auf?
                  {data.ai && ` · erstellt am ${new Date(data.ai.createdAt).toLocaleDateString("de-DE")}`}
                </CardDescription>
              </div>
              <Button size="sm" variant={data.ai ? "outline" : "default"} onClick={generate} disabled={generating || data.reviewCount === 0}>
                {generating ? <LoaderIcon className="animate-spin" /> : <SparklesIcon />}
                {generating ? "Analysiere…" : data.ai ? "Neu erstellen" : "Zusammenfassung erstellen"}
              </Button>
            </CardHeader>
            <CardContent>
              {generating && !data.ai && <p className="text-sm text-muted-foreground">Claude liest dein Jahr – das kann bis zu einer Minute dauern.</p>}
              {data.ai ? (
                <Markdown content={data.ai.content} />
              ) : (
                !generating && (
                  <p className="text-sm text-muted-foreground">
                    {data.reviewCount === 0
                      ? "Für dieses Jahr liegen noch keine Tagesreviews vor."
                      : "Erzeuge eine persönliche Auswertung deiner Reviews mit Claude. Benötigt ANTHROPIC_API_KEY auf dem Server."}
                  </p>
                )
              )}
            </CardContent>
          </Card>

          {/* Monate */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Monatsverlauf</CardTitle>
                <CardDescription>Ø Stimmung pro Monat (Balken) · Checklisten-Quote darunter</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-12 items-end gap-1.5" style={{ height: 140 }}>
                {data.months.map((m) => (
                  <div key={m.month} className="group relative flex h-full flex-col justify-end" title={`${MONTHS[m.month - 1]}: Stimmung ${m.mood ?? "–"}, Energie ${m.energy ?? "–"}`}>
                    <div className="mb-1 text-center text-[10px] text-muted-foreground tabular-nums opacity-0 group-hover:opacity-100">{m.mood ?? ""}</div>
                    <div className="rounded-t-[4px] bg-[var(--chart-2)] transition-opacity group-hover:opacity-80" style={{ height: `${((m.mood ?? 0) / 10) * 100}%` }} />
                  </div>
                ))}
              </div>
              <div className="mt-1.5 grid grid-cols-12 gap-1.5 text-center text-[10px] text-muted-foreground">
                {data.months.map((m) => (
                  <div key={m.month}>
                    <div>{MONTHS[m.month - 1]}</div>
                    <div className="tabular-nums">{m.completion != null ? `${m.completion}%` : "–"}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Häufigste Aktivitäten</CardTitle>
                  <CardDescription>Begriffe aus „Was habe ich heute gemacht?“ – Anzahl Tage</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="grid gap-2">
                {data.topActivities.length === 0 && <p className="text-sm text-muted-foreground">Keine Daten.</p>}
                {data.topActivities.slice(0, 10).map((t) => (
                  <div key={t.term} className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-3 text-sm">
                    <span className="truncate capitalize">{t.term}</span>
                    <Progress value={(t.count / maxTerm) * 100} className="h-2" />
                    <span className="text-right text-xs text-muted-foreground tabular-nums">{t.count}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Meist erledigte Aufgaben</CardTitle>
                  <CardDescription>Aus der Daily Checklist</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {data.topTasks.map((t) => (
                  <Badge key={t.title} variant="outline" className="px-2 py-1 text-xs">
                    {t.title} <span className="ml-1 text-muted-foreground tabular-nums">{t.count}×</span>
                  </Badge>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <DayList title="Beste Tage" icon={ThumbsUpIcon} days={data.bestDays} tone="good" />
            <DayList title="Schwierigste Tage" icon={ThumbsDownIcon} days={data.worstDays} tone="bad" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <TextList title="Lern-Highlights" icon={BrainIcon} items={data.learningHighlights} />
            <TextList title="Wichtige Erkenntnisse" icon={LightbulbIcon} items={data.insights} />
          </div>

          {data.yearGoals.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Jahresziele</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {data.yearGoals.map((g) => (
                  <div key={g.id}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-medium">{g.title}</span>
                      <span className="text-muted-foreground tabular-nums">{g.progress}%</span>
                    </div>
                    <Progress value={g.progress} />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </>
  );
}

function Stat({ label, value, unit = "" }: { label: string; value?: number | null; unit?: string }) {
  return (
    <Card className="gap-1 py-4">
      <div className="px-4 text-xs text-muted-foreground">{label}</div>
      <div className="px-4 text-2xl font-semibold tabular-nums">{value != null ? `${value}${unit}` : "–"}</div>
    </Card>
  );
}

function DayList({ title, icon: Icon, days, tone }: { title: string; icon: React.ElementType; days: DayCard[]; tone: "good" | "bad" }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5">
          <Icon className={tone === "good" ? "size-4 text-emerald-500" : "size-4 text-orange-500"} /> {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        {days.length === 0 && <p className="text-sm text-muted-foreground">Keine Daten.</p>}
        {days.map((d) => (
          <a key={d.date} href={`/review?date=${d.date}`} className="flex gap-3 rounded-lg p-1 hover:bg-accent/50">
            <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-sm font-semibold tabular-nums">{d.score}</div>
            <div className="min-w-0">
              <div className="text-sm font-medium">{fmtMed(d.date)}</div>
              <div className="text-xs text-muted-foreground">
                Stimmung {d.mood ?? "–"} · Energie {d.energy ?? "–"} · Produktivität {d.productivity ?? "–"}
              </div>
              {d.note && <div className="mt-0.5 truncate text-xs text-muted-foreground">{d.note}</div>}
            </div>
          </a>
        ))}
      </CardContent>
    </Card>
  );
}

function TextList({ title, icon: Icon, items }: { title: string; icon: React.ElementType; items: { date: string; text: string }[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5">
          <Icon className="size-4 text-primary" /> {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid max-h-96 gap-3 overflow-y-auto">
        {items.length === 0 && <p className="text-sm text-muted-foreground">Keine Einträge.</p>}
        {items.map((it, i) => (
          <div key={i} className="border-l-2 border-primary/30 pl-3">
            <div className="text-[11px] text-muted-foreground">{fmtMed(it.date)}</div>
            <p className="text-sm leading-relaxed">{it.text}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
