"use client";
import useSWR from "swr";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { CompletionStats as Stats } from "@/lib/types";

const LABELS: { key: keyof Stats; label: string }[] = [
  { key: "day", label: "Tag" },
  { key: "week", label: "Woche" },
  { key: "month", label: "Monat" },
  { key: "year", label: "Jahr" },
];

export function CompletionStats({ date }: { date: string }) {
  const { data } = useSWR<Stats>(`/api/stats?date=${date}`);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {LABELS.map(({ key, label }) => {
        const s = data?.[key];
        return (
          <Card key={key} className="gap-2 py-4">
            <div className="flex items-baseline justify-between px-4">
              <span className="text-xs font-medium text-muted-foreground">Erfüllung {label}</span>
              <span className="text-[11px] text-muted-foreground tabular-nums">{s ? `${s.done}/${s.total}` : "–"}</span>
            </div>
            <div className="px-4 text-2xl font-semibold tracking-tight tabular-nums">{s ? `${s.rate}%` : "–"}</div>
            <div className="px-4">
              <Progress value={s?.rate ?? 0} />
            </div>
          </Card>
        );
      })}
    </div>
  );
}
