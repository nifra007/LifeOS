"use client";
import { useState } from "react";
import useSWR from "swr";
import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon, TableIcon, LineChartIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { BarTrend, TrendChart } from "@/components/charts/charts";
import { useToday } from "@/hooks/use-today";
import { fmtMed } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { DayPoint, Summary } from "@/lib/types";

interface AnalyticsData {
  from: string;
  to: string;
  days: number;
  series: DayPoint[];
  summary: Summary;
  previous: Summary;
}

const RANGES = [7, 30, 90, 365] as const;

/** Wöchentliche Mittelwerte für lange Zeiträume → ruhigere Linien. */
function bucket(series: DayPoint[], days: number): DayPoint[] {
  if (days <= 90) return series;
  const out: DayPoint[] = [];
  for (let i = 0; i < series.length; i += 7) {
    const chunk = series.slice(i, i + 7);
    const m = (k: keyof DayPoint) => {
      const v = chunk.map((p) => p[k]).filter((x): x is number => typeof x === "number");
      return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
    };
    out.push({
      ...chunk[0],
      energy: m("energy"),
      mood: m("mood"),
      productivity: m("productivity"),
      sleepQuality: m("sleepQuality"),
      completion: m("completion"),
      habitsDone: m("habitsDone") ?? 0,
      steps: m("steps"),
      water: m("water"),
      weight: m("weight"),
      restingHr: m("restingHr"),
    });
  }
  return out;
}

export default function AnalyticsPage() {
  const today = useToday();
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [table, setTable] = useState(false);
  const { data } = useSWR<AnalyticsData>(`/api/analytics?days=${days}&to=${today}`);
  const series = data ? bucket(data.series, days) : [];
  const unitNote = days > 90 ? "Wochenmittel" : "Tageswerte";

  return (
    <>
      <PageHeader
        title="Performance Analytics"
        description="Automatisch aus deinen Tagesreviews, Checklisten und Kennzahlen."
        actions={
          <>
            <Tabs value={String(days)} onValueChange={(v) => setDays(Number(v) as (typeof RANGES)[number])}>
              <TabsList>
                {RANGES.map((r) => (
                  <TabsTrigger key={r} value={String(r)}>
                    {r === 365 ? "1 Jahr" : `${r} Tage`}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <Button variant="outline" size="sm" onClick={() => setTable(!table)}>
              {table ? <LineChartIcon /> : <TableIcon />} {table ? "Charts" : "Tabelle"}
            </Button>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Ø Energie" value={data?.summary.energy} prev={data?.previous.energy} />
        <Kpi label="Ø Stimmung" value={data?.summary.mood} prev={data?.previous.mood} />
        <Kpi label="Ø Produktivität" value={data?.summary.productivity} prev={data?.previous.productivity} />
        <Kpi label="Ø Schlaf" value={data?.summary.sleepQuality} prev={data?.previous.sleepQuality} />
        <Kpi label="Checklisten-Erfüllung" value={data?.summary.completion} prev={data?.previous.completion} unit="%" />
      </div>

      {!data ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : table ? (
        <DataTable series={data.series} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <ChartCard title="Energie-Verlauf" desc={unitNote}>
            <TrendChart data={series} dataKey="energy" color="var(--chart-1)" domain={[0, 10]} ticks={[0, 5, 10]} />
          </ChartCard>
          <ChartCard title="Stimmung" desc={unitNote}>
            <TrendChart data={series} dataKey="mood" color="var(--chart-2)" domain={[0, 10]} ticks={[0, 5, 10]} />
          </ChartCard>
          <ChartCard title="Produktivität" desc={unitNote}>
            <TrendChart data={series} dataKey="productivity" color="var(--chart-3)" domain={[0, 10]} ticks={[0, 5, 10]} />
          </ChartCard>
          <ChartCard title="Schlafqualität" desc={unitNote}>
            <TrendChart data={series} dataKey="sleepQuality" color="var(--chart-4)" domain={[0, 10]} ticks={[0, 5, 10]} />
          </ChartCard>
          <ChartCard title="Checklisten-Erfüllung" desc={`${unitNote} · Prozent erledigter Aufgaben`}>
            <BarTrend data={series} dataKey="completion" color="var(--chart-1)" unit="%" domain={[0, 100]} />
          </ChartCard>
          <ChartCard title="Gewohnheiten" desc={`${unitNote} · erledigte Gewohnheiten pro Tag`}>
            <BarTrend data={series} dataKey="habitsDone" color="var(--chart-5)" />
          </ChartCard>
          <ChartCard title="Schritte" desc={unitNote}>
            <BarTrend data={series} dataKey="steps" color="var(--chart-3)" format={(v) => v.toLocaleString("de-DE")} />
          </ChartCard>
          <ChartCard title="Gewicht" desc="kg">
            <TrendChart data={series} dataKey="weight" color="var(--chart-2)" unit=" kg" area={false} />
          </ChartCard>
        </div>
      )}

      {data && <Correlations series={data.series} />}
    </>
  );
}

function Kpi({ label, value, prev, unit = "" }: { label: string; value?: number | null; prev?: number | null; unit?: string }) {
  const delta = value != null && prev != null ? Math.round((value - prev) * 10) / 10 : null;
  const Icon = delta == null || delta === 0 ? MinusIcon : delta > 0 ? ArrowUpRightIcon : ArrowDownRightIcon;
  return (
    <Card className="gap-1 py-4">
      <div className="px-4 text-xs text-muted-foreground">{label}</div>
      <div className="flex items-baseline gap-2 px-4">
        <span className="text-2xl font-semibold tabular-nums">{value != null ? `${value}${unit}` : "–"}</span>
        {delta != null && (
          <span
            className={cn(
              "flex items-center text-xs font-medium tabular-nums",
              delta > 0 ? "text-emerald-600 dark:text-emerald-400" : delta < 0 ? "text-orange-600 dark:text-orange-400" : "text-muted-foreground",
            )}
            title="Veränderung zum vorherigen Zeitraum"
          >
            <Icon className="size-3.5" />
            {delta > 0 ? "+" : ""}
            {delta}
          </span>
        )}
      </div>
      <div className="px-4 text-[11px] text-muted-foreground">vs. vorheriger Zeitraum</div>
    </Card>
  );
}

function ChartCard({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          {desc && <CardDescription>{desc}</CardDescription>}
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** Einfache Pearson-Korrelationen als Musterhinweise. */
function Correlations({ series }: { series: DayPoint[] }) {
  const pairs: [keyof DayPoint, keyof DayPoint, string][] = [
    ["sleepQuality", "energy", "Schlaf → Energie"],
    ["sleepQuality", "mood", "Schlaf → Stimmung"],
    ["energy", "productivity", "Energie → Produktivität"],
    ["productivity", "completion", "Produktivität → Checkliste"],
    ["steps", "mood", "Schritte → Stimmung"],
  ];
  const r = (a: keyof DayPoint, b: keyof DayPoint) => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (const p of series) {
      const x = p[a];
      const y = p[b];
      if (typeof x === "number" && typeof y === "number") {
        xs.push(x);
        ys.push(y);
      }
    }
    if (xs.length < 5) return null;
    const mx = xs.reduce((s, v) => s + v, 0) / xs.length;
    const my = ys.reduce((s, v) => s + v, 0) / ys.length;
    let num = 0,
      dx = 0,
      dy = 0;
    for (let i = 0; i < xs.length; i++) {
      num += (xs[i] - mx) * (ys[i] - my);
      dx += (xs[i] - mx) ** 2;
      dy += (ys[i] - my) ** 2;
    }
    return dx && dy ? Math.round((num / Math.sqrt(dx * dy)) * 100) / 100 : null;
  };
  const rows = pairs.map(([a, b, label]) => ({ label, r: r(a, b) })).filter((x) => x.r != null);
  if (!rows.length) return null;
  return (
    <Card className="mt-4">
      <CardHeader>
        <div>
          <CardTitle>Muster & Zusammenhänge</CardTitle>
          <CardDescription>Korrelation im gewählten Zeitraum (−1 bis +1) – Hinweis, kein Beweis für Kausalität</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {rows.map(({ label, r }) => {
          const strength = Math.abs(r!) >= 0.5 ? "stark" : Math.abs(r!) >= 0.3 ? "mittel" : "schwach";
          return (
            <div key={label} className="rounded-lg border bg-muted/20 p-3">
              <div className="text-xs text-muted-foreground">{label}</div>
              <div className="mt-1 text-lg font-semibold tabular-nums">{r! > 0 ? "+" : ""}{r}</div>
              <div className="text-[11px] text-muted-foreground">{strength}</div>
              <div className="relative mt-2 h-1.5 rounded-full bg-muted">
                <div className="absolute top-0 left-1/2 h-full w-px bg-border" />
                <div
                  className="absolute top-0 h-full rounded-full bg-primary"
                  style={r! >= 0 ? { left: "50%", width: `${r! * 50}%` } : { right: "50%", width: `${-r! * 50}%` }}
                />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function DataTable({ series }: { series: DayPoint[] }) {
  const cols: [keyof DayPoint, string][] = [
    ["energy", "Energie"],
    ["mood", "Stimmung"],
    ["productivity", "Produktivität"],
    ["sleepQuality", "Schlaf"],
    ["completion", "Checkliste %"],
    ["habitsDone", "Gewohnheiten"],
    ["steps", "Schritte"],
    ["water", "Wasser"],
    ["weight", "Gewicht"],
  ];
  return (
    <Card className="overflow-hidden py-0">
      <div className="max-h-[70vh] overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-muted text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2 text-left font-medium">Datum</th>
              {cols.map(([, l]) => (
                <th key={l} className="px-3 py-2 text-right font-medium">
                  {l}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...series].reverse().map((p) => (
              <tr key={p.date} className="border-t">
                <td className="px-4 py-1.5 whitespace-nowrap">{fmtMed(p.date)}</td>
                {cols.map(([k]) => (
                  <td key={k} className="px-3 py-1.5 text-right tabular-nums">
                    {p[k] == null ? "–" : typeof p[k] === "number" ? (p[k] as number).toLocaleString("de-DE") : String(p[k])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
