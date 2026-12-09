"use client";
import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { FlameIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, Trash2Icon, TrophyIcon } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/page-header";
import { HabitRow } from "@/components/habit-row";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToday } from "@/hooks/use-today";
import { api } from "@/lib/client";
import { addDays, fmtMed, startOfWeek } from "@/lib/dates";
import { EVENT_COLORS, HABIT_CATEGORIES, type HabitCategoryKey } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { HabitWithStreak } from "@/lib/types";

const WEEKS = 17;

export default function HabitsPage() {
  const today = useToday();
  const { data, mutate } = useSWR<HabitWithStreak[]>(`/api/habits?date=${today}`);
  const [editing, setEditing] = useState<HabitWithStreak | null>(null);
  const [open, setOpen] = useState(false);

  const best = data?.reduce<HabitWithStreak | null>((b, h) => (!b || h.streak.current > b.streak.current ? h : b), null);
  const doneToday = data?.filter((h) => h.streak.doneToday).length ?? 0;

  const toggleDay = async (h: HabitWithStreak, date: string) => {
    await api.post(`/api/habits/${h.id}/toggle`, { date });
    mutate();
  };
  const remove = async (h: HabitWithStreak) => {
    if (!confirm(`Gewohnheit „${h.name}“ inkl. Verlauf löschen?`)) return;
    await api.del(`/api/habits/${h.id}`);
    mutate();
  };

  return (
    <>
      <PageHeader
        title="Gewohnheiten & Streaks"
        description="Lesen, Lernen, Sport, Ernährung – und deine eigenen Routinen."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <PlusIcon /> Gewohnheit
          </Button>
        }
      />

      {data && data.length > 0 && (
        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Kpi label="Heute erledigt" value={`${doneToday}/${data.length}`} />
          <Kpi label="Längste aktive Serie" value={best ? `${best.streak.current} Tage` : "–"} hint={best?.name} icon={FlameIcon} />
          <Kpi label="Allzeit-Bestwert" value={`${Math.max(...data.map((h) => h.streak.best))} Tage`} icon={TrophyIcon} />
          <Kpi label="Quote 30 Tage" value={`${Math.round((data.reduce((a, h) => a + h.streak.last30, 0) / (data.length * 30)) * 100)}%`} />
        </div>
      )}

      {!data ? (
        <Skeleton className="h-80" />
      ) : data.length === 0 ? (
        <EmptyState icon={FlameIcon} title="Noch keine Gewohnheiten" description="Lege Gewohnheiten an und verknüpfe sie mit wiederkehrenden Aufgaben – das Abhaken zählt automatisch für den Streak." />
      ) : (
        <div className="grid gap-4">
          {data.map((h) => (
            <Card key={h.id} className="gap-3 py-4">
              <div className="flex items-center gap-2 px-4">
                <div className="flex-1">
                  <HabitRow habit={h} date={today} onChange={() => mutate()} />
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label="Aktionen">
                      <MoreHorizontalIcon />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onSelect={() => {
                        setEditing(h);
                        setOpen(true);
                      }}
                    >
                      <PencilIcon /> Bearbeiten
                    </DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" onSelect={() => remove(h)}>
                      <Trash2Icon /> Löschen
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="overflow-x-auto px-4 pb-1">
                <Heatmap habit={h} today={today} onToggle={(d) => toggleDay(h, d)} />
              </div>
            </Card>
          ))}
        </div>
      )}
      <HabitDialog open={open} onOpenChange={setOpen} editing={editing} onSaved={() => mutate()} />
    </>
  );
}

function Kpi({ label, value, hint, icon: Icon }: { label: string; value: string; hint?: string; icon?: React.ElementType }) {
  return (
    <Card className="gap-1 py-4">
      <div className="flex items-center gap-1.5 px-4 text-xs text-muted-foreground">
        {Icon && <Icon className="size-3.5" />} {label}
      </div>
      <div className="px-4 text-xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="px-4 text-xs text-muted-foreground">{hint}</div>}
    </Card>
  );
}

/** GitHub-artige Heatmap der letzten Wochen – Klick toggelt einen Tag. */
function Heatmap({ habit, today, onToggle }: { habit: HabitWithStreak; today: string; onToggle: (d: string) => void }) {
  const done = new Set(habit.history);
  const start = addDays(startOfWeek(today), -(WEEKS - 1) * 7);
  const weeks = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  return (
    <div className="flex gap-[3px]">
      <div className="mr-1 flex flex-col gap-[3px] text-[9px] leading-[13px] text-muted-foreground">
        {["Mo", "", "Mi", "", "Fr", "", "So"].map((l, i) => (
          <span key={i} className="h-[13px]">
            {l}
          </span>
        ))}
      </div>
      {weeks.map((week, wi) => (
        <div key={wi} className="flex flex-col gap-[3px]">
          {week.map((d) => {
            const future = d > today;
            const on = done.has(d);
            return (
              <button
                key={d}
                disabled={future}
                onClick={() => onToggle(d)}
                title={`${fmtMed(d)}${on ? " · erledigt" : ""}`}
                className={cn("size-[13px] rounded-[3px] transition-transform hover:scale-125", future ? "opacity-0" : !on && "bg-muted", d === today && "ring-1 ring-foreground/40")}
                style={on ? { background: habit.color } : undefined}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

function HabitDialog({ open, onOpenChange, editing, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; editing: HabitWithStreak | null; onSaved: () => void }) {
  const blank = { name: "", category: "CUSTOM" as HabitCategoryKey, icon: "✨", color: "#6366f1" };
  const [v, setV] = useState(blank);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const key = `${open}-${editing?.id ?? "new"}`;
  if (key !== lastKey) {
    setLastKey(key);
    if (open) setV(editing ? { name: editing.name, category: editing.category, icon: editing.icon, color: editing.color } : blank);
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) await api.patch(`/api/habits/${editing.id}`, v);
    else await api.post("/api/habits", v);
    toast.success("Gespeichert");
    onSaved();
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Gewohnheit bearbeiten" : "Neue Gewohnheit"}</DialogTitle>
          <DialogDescription>Tipp: Verknüpfe sie in einer wiederkehrenden Aufgabe, dann zählt das Abhaken automatisch.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid grid-cols-[4rem_1fr] gap-3">
            <div className="grid gap-2">
              <Label htmlFor="h-icon">Icon</Label>
              <Input id="h-icon" value={v.icon} maxLength={4} onChange={(e) => setV({ ...v, icon: e.target.value })} className="text-center text-lg" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="h-name">Name</Label>
              <Input id="h-name" required value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="z. B. Kalt duschen" />
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Kategorie</Label>
            <Select value={v.category} onValueChange={(c) => setV({ ...v, category: c as HabitCategoryKey, icon: v.icon === HABIT_CATEGORIES[v.category].icon || !v.icon ? HABIT_CATEGORIES[c as HabitCategoryKey].icon : v.icon })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(HABIT_CATEGORIES) as HabitCategoryKey[]).map((c) => (
                  <SelectItem key={c} value={c}>
                    {HABIT_CATEGORIES[c].icon} {HABIT_CATEGORIES[c].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Farbe</Label>
            <div className="flex flex-wrap gap-2">
              {EVENT_COLORS.map((c) => (
                <button
                  type="button"
                  key={c.value}
                  onClick={() => setV({ ...v, color: c.value })}
                  className={cn("size-7 rounded-full ring-offset-2 ring-offset-background", v.color === c.value && "ring-2 ring-foreground")}
                  style={{ background: c.value }}
                  aria-label={c.name}
                />
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Abbrechen
            </Button>
            <Button type="submit">Speichern</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
