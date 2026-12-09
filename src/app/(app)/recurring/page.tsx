"use client";
import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { MoreHorizontalIcon, PencilIcon, PlusIcon, RepeatIcon, Trash2Icon } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToday } from "@/hooks/use-today";
import { api } from "@/lib/client";
import { describeRule } from "@/lib/recurrence";
import { FREQUENCIES, PRIORITIES, TASK_CATEGORIES, type PriorityKey } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { HabitWithStreak, RecurringTask } from "@/lib/types";

type Freq = keyof typeof FREQUENCIES;
const WEEKDAYS = [
  { v: 1, l: "Mo" },
  { v: 2, l: "Di" },
  { v: 3, l: "Mi" },
  { v: 4, l: "Do" },
  { v: 5, l: "Fr" },
  { v: 6, l: "Sa" },
  { v: 0, l: "So" },
];
const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

interface FormState {
  title: string;
  description: string;
  category: string;
  priority: PriorityKey;
  dueTime: string;
  frequency: Freq;
  interval: number;
  daysOfWeek: number[];
  dayOfMonth: number;
  monthOfYear: number;
  startDate: string;
  endDate: string;
  habitId: string | null;
}

export default function RecurringPage() {
  const today = useToday();
  const { data, mutate } = useSWR<RecurringTask[]>("/api/recurring");
  const [editing, setEditing] = useState<RecurringTask | null>(null);
  const [open, setOpen] = useState(false);

  const groups = (Object.keys(FREQUENCIES) as Freq[]).map((f) => ({ f, items: data?.filter((r) => r.frequency === f) ?? [] }));

  const toggleActive = async (r: RecurringTask) => {
    mutate(data?.map((x) => (x.id === r.id ? { ...x, active: !x.active } : x)), { revalidate: false });
    await api.patch(`/api/recurring/${r.id}`, { active: !r.active });
    mutate();
  };
  const remove = async (r: RecurringTask) => {
    if (!confirm(`„${r.title}“ löschen? Bereits erledigte Instanzen bleiben erhalten.`)) return;
    await api.del(`/api/recurring/${r.id}`);
    toast.success("Wiederholung gelöscht");
    mutate();
  };

  return (
    <>
      <PageHeader
        title="Wiederkehrende Aufgaben"
        description="Erscheinen automatisch in der Tagescheckliste, sobald sie fällig sind."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <PlusIcon /> Neue Wiederholung
          </Button>
        }
      />
      {!data ? (
        <Skeleton className="h-64" />
      ) : data.length === 0 ? (
        <EmptyState icon={RepeatIcon} title="Noch keine Wiederholungen" description="z. B. Kreatin nehmen (täglich), Zimmer reinigen (wöchentlich), Finanzen prüfen (monatlich)." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {groups.map(({ f, items }) => (
            <Card key={f} className="gap-2 py-4">
              <div className="flex items-center justify-between px-5">
                <span className="text-sm font-semibold">{FREQUENCIES[f]}</span>
                <span className="text-xs text-muted-foreground">{items.length}</span>
              </div>
              <div className="flex flex-col px-2">
                {items.length === 0 && <p className="px-3 py-2 text-sm text-muted-foreground">–</p>}
                {items.map((r) => (
                  <div key={r.id} className={cn("group flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-accent/50", !r.active && "opacity-50")}>
                    <Switch checked={r.active} onCheckedChange={() => toggleActive(r)} aria-label="Aktiv" />
                    <button
                      className="min-w-0 flex-1 text-left"
                      onClick={() => {
                        setEditing(r);
                        setOpen(true);
                      }}
                    >
                      <div className="truncate text-sm font-medium">{r.title}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <span>{describeRule(r)}</span>
                        {r.dueTime && <span>· {r.dueTime}</span>}
                        <Badge variant="outline">{r.category}</Badge>
                        {r.priority !== "MEDIUM" && <Badge className={PRIORITIES[r.priority].className}>{PRIORITIES[r.priority].label}</Badge>}
                        {r.habit && <Badge variant="soft">{r.habit.icon} {r.habit.name}</Badge>}
                      </div>
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label="Aktionen">
                          <MoreHorizontalIcon />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onSelect={() => {
                            setEditing(r);
                            setOpen(true);
                          }}
                        >
                          <PencilIcon /> Bearbeiten
                        </DropdownMenuItem>
                        <DropdownMenuItem variant="destructive" onSelect={() => remove(r)}>
                          <Trash2Icon /> Löschen
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
      <RecurringDialog open={open} onOpenChange={setOpen} editing={editing} today={today} onSaved={() => mutate()} />
    </>
  );
}

function RecurringDialog({
  open,
  onOpenChange,
  editing,
  today,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: RecurringTask | null;
  today: string;
  onSaved: () => void;
}) {
  const { data: habits } = useSWR<HabitWithStreak[]>(open ? "/api/habits" : null);
  const init = (): FormState =>
    editing
      ? {
          title: editing.title,
          description: editing.description ?? "",
          category: editing.category,
          priority: editing.priority,
          dueTime: editing.dueTime ?? "",
          frequency: editing.frequency,
          interval: editing.interval,
          daysOfWeek: editing.daysOfWeek,
          dayOfMonth: editing.dayOfMonth ?? Number(editing.startDate.slice(8)),
          monthOfYear: editing.monthOfYear ?? Number(editing.startDate.slice(5, 7)),
          startDate: editing.startDate,
          endDate: editing.endDate ?? "",
          habitId: editing.habitId,
        }
      : {
          title: "",
          description: "",
          category: "Allgemein",
          priority: "MEDIUM",
          dueTime: "",
          frequency: "DAILY",
          interval: 1,
          daysOfWeek: [],
          dayOfMonth: Number(today.slice(8)),
          monthOfYear: Number(today.slice(5, 7)),
          startDate: today,
          endDate: "",
          habitId: null,
        };
  const [v, setV] = useState<FormState>(init);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const key = `${open}-${editing?.id ?? "new"}`;
  if (key !== lastKey) {
    setLastKey(key);
    if (open) setV(init());
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: v.title,
      description: v.description || null,
      category: v.category,
      priority: v.priority,
      dueTime: v.dueTime || null,
      frequency: v.frequency,
      interval: v.interval,
      daysOfWeek: v.frequency === "WEEKLY" ? v.daysOfWeek : [],
      dayOfMonth: v.frequency === "MONTHLY" || v.frequency === "YEARLY" ? v.dayOfMonth : null,
      monthOfYear: v.frequency === "YEARLY" ? v.monthOfYear : null,
      startDate: v.startDate,
      endDate: v.endDate || null,
      habitId: v.habitId,
    };
    if (editing) await api.patch(`/api/recurring/${editing.id}`, payload);
    else await api.post("/api/recurring", payload);
    toast.success(editing ? "Gespeichert" : "Wiederholung angelegt");
    onSaved();
    onOpenChange(false);
  };

  const unit = { DAILY: "Tag(e)", WEEKLY: "Woche(n)", MONTHLY: "Monat(e)", YEARLY: "Jahr(e)" }[v.frequency];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Wiederholung bearbeiten" : "Neue Wiederholung"}</DialogTitle>
          <DialogDescription>Daily, Weekly, Monthly oder Yearly – wird automatisch in die Checkliste übernommen.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="r-title">Titel</Label>
            <Input id="r-title" required value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="z. B. Kreatin nehmen" />
          </div>
          <div className="grid gap-2">
            <Label>Rhythmus</Label>
            <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1">
              {(Object.keys(FREQUENCIES) as Freq[]).map((f) => (
                <button
                  type="button"
                  key={f}
                  onClick={() => setV({ ...v, frequency: f })}
                  className={cn("rounded-md py-1.5 text-xs font-medium", v.frequency === f ? "bg-background shadow-sm" : "text-muted-foreground")}
                >
                  {FREQUENCIES[f]}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>Alle</span>
            <Input type="number" min={1} max={365} value={v.interval} onChange={(e) => setV({ ...v, interval: Math.max(1, Number(e.target.value) || 1) })} className="w-20" />
            <span>{unit}</span>
          </div>
          {v.frequency === "WEEKLY" && (
            <div className="grid gap-2">
              <Label>An Wochentagen</Label>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAYS.map((d) => {
                  const on = v.daysOfWeek.includes(d.v);
                  return (
                    <button
                      type="button"
                      key={d.v}
                      onClick={() => setV({ ...v, daysOfWeek: on ? v.daysOfWeek.filter((x) => x !== d.v) : [...v.daysOfWeek, d.v] })}
                      className={cn("size-9 rounded-full border text-xs font-medium", on ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent")}
                    >
                      {d.l}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">Ohne Auswahl: Wochentag des Startdatums.</p>
            </div>
          )}
          {(v.frequency === "MONTHLY" || v.frequency === "YEARLY") && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>Am</span>
              <Input type="number" min={1} max={31} value={v.dayOfMonth} onChange={(e) => setV({ ...v, dayOfMonth: Math.min(31, Math.max(1, Number(e.target.value) || 1)) })} className="w-20" />
              <span>.</span>
              {v.frequency === "YEARLY" && (
                <Select value={String(v.monthOfYear)} onValueChange={(m) => setV({ ...v, monthOfYear: Number(m) })}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((m, i) => (
                      <SelectItem key={m} value={String(i + 1)}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <span className="text-xs text-muted-foreground">(bei kürzeren Monaten: Monatsende)</span>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label>Kategorie</Label>
              <Select value={v.category} onValueChange={(category) => setV({ ...v, category })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from(new Set([...TASK_CATEGORIES, v.category])).map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Priorität</Label>
              <Select value={v.priority} onValueChange={(p) => setV({ ...v, priority: p as PriorityKey })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(PRIORITIES) as PriorityKey[]).map((p) => (
                    <SelectItem key={p} value={p}>
                      {PRIORITIES[p].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="r-time">Uhrzeit</Label>
              <Input id="r-time" type="time" value={v.dueTime} onChange={(e) => setV({ ...v, dueTime: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="r-start">Start</Label>
              <Input id="r-start" type="date" required value={v.startDate} onChange={(e) => setV({ ...v, startDate: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="r-end">Ende (optional)</Label>
              <Input id="r-end" type="date" value={v.endDate} onChange={(e) => setV({ ...v, endDate: e.target.value })} />
            </div>
            {habits && habits.length > 0 && (
              <div className="grid gap-2">
                <Label>Gewohnheit</Label>
                <Select value={v.habitId ?? "none"} onValueChange={(h) => setV({ ...v, habitId: h === "none" ? null : h })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Keine</SelectItem>
                    {habits.map((h) => (
                      <SelectItem key={h.id} value={h.id}>
                        {h.icon} {h.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="r-desc">Beschreibung</Label>
            <Textarea id="r-desc" value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} className="min-h-14" />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Abbrechen
            </Button>
            <Button type="submit">{editing ? "Speichern" : "Anlegen"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
