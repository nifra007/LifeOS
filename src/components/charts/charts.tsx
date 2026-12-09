"use client";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts";
import { fmtMed, fmtShort } from "@/lib/dates";

/**
 * Chart-Bausteine nach den Dataviz-Regeln:
 * eine Reihe pro Chart (Small Multiples statt Dual-Axis), 2px-Linien,
 * zurückhaltendes Grid, Tooltip mit Fadenkreuz, Texte in Text-Farben.
 */

const AXIS = { fontSize: 11, fill: "var(--muted-foreground)" } as const;
const compact = new Intl.NumberFormat("de-DE", { notation: "compact", maximumFractionDigits: 1 });
const yTick = (v: number) => (Math.abs(v) >= 1000 ? compact.format(v) : String(v));

type Formatter = (v: number) => string;

function ChartTooltip({
  active,
  payload,
  label,
  unit,
  format,
}: TooltipProps<number, string> & { unit?: string; format?: Formatter; payload?: { value: number; name: string; color?: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-lg">
      <div className="mb-1 text-muted-foreground">{label ? fmtMed(String(label)) : ""}</div>
      <div className="flex items-center gap-2">
        <span className="size-2 rounded-full" style={{ background: p.color }} />
        <span className="font-semibold text-foreground tabular-nums">
          {p.value == null ? "–" : format ? format(p.value) : p.value}
          {unit}
        </span>
      </div>
    </div>
  );
}

export function TrendChart<T extends { date: string }>({
  data,
  dataKey,
  color = "var(--chart-1)",
  domain,
  unit,
  height = 180,
  format,
  area = true,
  ticks,
}: {
  data: T[];
  dataKey: keyof T & string;
  color?: string;
  domain?: [number | "auto", number | "auto"];
  unit?: string;
  height?: number;
  format?: Formatter;
  area?: boolean;
  ticks?: number[];
}) {
  const dense = data.length > 45;
  const gradientId = `g-${dataKey}`;
  const common = (
    <>
      <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="0" />
      <XAxis
        dataKey="date"
        tickFormatter={(d: string) => fmtShort(d)}
        tick={AXIS}
        tickLine={false}
        axisLine={false}
        minTickGap={dense ? 40 : 20}
        tickMargin={6}
      />
      <YAxis domain={domain ?? ["auto", "auto"]} ticks={ticks} tick={AXIS} tickLine={false} axisLine={false} width={36} allowDecimals={false} tickFormatter={yTick} />
      <Tooltip
        cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1, strokeDasharray: "3 3" }}
        content={<ChartTooltip unit={unit} format={format} />}
      />
    </>
  );
  return (
    <ResponsiveContainer width="100%" height={height}>
      {area ? (
        <AreaChart data={data} margin={{ top: 6, right: 6, left: -6, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          {common}
          <Area
            type="monotone"
            dataKey={dataKey as never}
            stroke={color}
            strokeWidth={2}
            fill={`url(#${gradientId})`}
            connectNulls
            dot={!dense ? { r: 2.5, strokeWidth: 0, fill: color } : false}
            activeDot={{ r: 4.5, strokeWidth: 2, stroke: "var(--card)" }}
            isAnimationActive={false}
          />
        </AreaChart>
      ) : (
        <LineChart data={data} margin={{ top: 6, right: 6, left: -6, bottom: 0 }}>
          {common}
          <Line
            type="monotone"
            dataKey={dataKey as never}
            stroke={color}
            strokeWidth={2}
            connectNulls
            dot={false}
            activeDot={{ r: 4.5, strokeWidth: 2, stroke: "var(--card)" }}
            isAnimationActive={false}
          />
        </LineChart>
      )}
    </ResponsiveContainer>
  );
}

export function BarTrend<T extends { date: string }>({
  data,
  dataKey,
  color = "var(--chart-1)",
  unit,
  height = 180,
  domain,
  format,
}: {
  data: T[];
  dataKey: keyof T & string;
  color?: string;
  unit?: string;
  height?: number;
  domain?: [number | "auto", number | "auto"];
  format?: Formatter;
}) {
  const dense = data.length > 45;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 6, right: 6, left: -6, bottom: 0 }} barCategoryGap={dense ? 1 : "18%"}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="date" tickFormatter={(d: string) => fmtShort(d)} tick={AXIS} tickLine={false} axisLine={false} minTickGap={dense ? 40 : 20} tickMargin={6} />
        <YAxis domain={domain ?? [0, "auto"]} tick={AXIS} tickLine={false} axisLine={false} width={36} allowDecimals={false} tickFormatter={yTick} />
        <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.6 }} content={<ChartTooltip unit={unit} format={format} />} />
        <Bar dataKey={dataKey as never} fill={color} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Mini-Sparkline ohne Achsen für Widgets. */
export function Sparkline<T extends object>({ data, dataKey, color = "var(--chart-1)", height = 48 }: { data: T[]; dataKey: keyof T & string; color?: string; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 4, right: 2, left: 2, bottom: 2 }}>
        <defs>
          <linearGradient id={`spark-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.25} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <YAxis hide domain={[0, 10]} />
        <Area type="monotone" dataKey={dataKey as never} stroke={color} strokeWidth={2} fill={`url(#spark-${dataKey})`} connectNulls dot={false} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
