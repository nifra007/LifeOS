"use client";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addDays, fmtLong } from "@/lib/dates";
import { useToday } from "@/hooks/use-today";

export function DateNav({ date, onChange }: { date: string; onChange: (d: string) => void }) {
  const today = useToday();
  const rel = date === today ? "Heute" : date === addDays(today, -1) ? "Gestern" : date === addDays(today, 1) ? "Morgen" : null;
  return (
    <div className="flex items-center gap-1">
      <Button variant="outline" size="icon-sm" onClick={() => onChange(addDays(date, -1))} aria-label="Vorheriger Tag">
        <ChevronLeftIcon />
      </Button>
      <label className="relative">
        <span className="flex h-8 cursor-pointer items-center rounded-md border bg-card px-3 text-sm font-medium shadow-xs hover:bg-accent">
          {rel && <span className="mr-1.5 text-primary">{rel} ·</span>}
          <span className="hidden sm:inline">{fmtLong(date)}</span>
          <span className="sm:hidden">{date.split("-").reverse().join(".")}</span>
        </span>
        <input
          type="date"
          value={date}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0"
          aria-label="Datum wählen"
        />
      </label>
      <Button variant="outline" size="icon-sm" onClick={() => onChange(addDays(date, 1))} aria-label="Nächster Tag">
        <ChevronRightIcon />
      </Button>
      {date !== today && (
        <Button variant="ghost" size="sm" onClick={() => onChange(today)}>
          Heute
        </Button>
      )}
    </div>
  );
}
