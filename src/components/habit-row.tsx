"use client";
import { CheckIcon, FlameIcon } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";
import type { HabitWithStreak } from "@/lib/types";

export function HabitRow({
  habit,
  date,
  onChange,
  compact,
}: {
  habit: HabitWithStreak;
  date: string;
  onChange: () => void;
  compact?: boolean;
}) {
  const doneServer = habit.history.includes(date);
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const done = optimistic ?? doneServer;
  const streak = habit.streak.current + (optimistic === true && !doneServer ? 1 : optimistic === false && doneServer ? -1 : 0);

  const toggle = async () => {
    setOptimistic(!done);
    try {
      await api.post(`/api/habits/${habit.id}/toggle`, { date, done: !done });
      onChange();
    } finally {
      setTimeout(() => setOptimistic(null), 400);
    }
  };

  return (
    <div className={cn("flex items-center gap-3 rounded-lg py-1.5", !compact && "px-1")}>
      <button
        onClick={toggle}
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-lg border text-base transition-all",
          done ? "border-transparent text-white shadow-sm" : "hover:border-foreground/30",
        )}
        style={done ? { background: habit.color } : undefined}
        aria-label={done ? `${habit.name} heute nicht erledigt` : `${habit.name} heute erledigt`}
      >
        {done ? <CheckIcon className="size-4" strokeWidth={3} /> : <span>{habit.icon}</span>}
      </button>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{habit.name}</div>
        {!compact && <div className="text-xs text-muted-foreground">Bestwert {habit.streak.best} · {habit.streak.last30}/30 Tage</div>}
      </div>
      <div
        className={cn(
          "flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
          streak > 0 ? "bg-orange-500/10 text-orange-600 dark:text-orange-400" : "text-muted-foreground",
        )}
      >
        <FlameIcon className="size-3.5" />
        {streak}
      </div>
    </div>
  );
}
