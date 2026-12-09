"use client";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

const FACES = ["😫", "😣", "😕", "😐", "🙂", "😊", "😄", "😁", "🤩", "🔥"];

export function ScoreSlider({
  label,
  icon: Icon,
  value,
  onChange,
  low,
  high,
}: {
  label: string;
  icon: React.ElementType;
  value: number | null;
  onChange: (v: number | null) => void;
  low: string;
  high: string;
}) {
  const color =
    value == null ? "text-muted-foreground" : value >= 8 ? "text-emerald-600 dark:text-emerald-400" : value >= 5 ? "text-foreground" : "text-orange-600 dark:text-orange-400";
  return (
    <div className="rounded-lg border bg-muted/20 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Icon className="size-4 text-muted-foreground" /> {label}
        </div>
        <div className="flex items-center gap-2">
          {value != null && (
            <button onClick={() => onChange(null)} className="text-[11px] text-muted-foreground hover:text-foreground">
              zurücksetzen
            </button>
          )}
          <span className={cn("flex items-center gap-1 text-lg font-semibold tabular-nums", color)}>
            {value != null && <span className="text-base">{FACES[value - 1]}</span>}
            {value ?? "–"}
            <span className="text-xs font-normal text-muted-foreground">/10</span>
          </span>
        </div>
      </div>
      <Slider
        min={1}
        max={10}
        step={1}
        value={[value ?? 5]}
        onValueChange={([v]) => onChange(v)}
        className={cn(value == null && "opacity-40")}
        aria-label={label}
      />
      <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </div>
  );
}
