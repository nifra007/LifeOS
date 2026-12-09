"use client";
import { useState } from "react";
import useSWR from "swr";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PRIORITIES, TASK_CATEGORIES, type PriorityKey } from "@/lib/constants";
import type { HabitWithStreak, Task } from "@/lib/types";

export interface TaskFormValues {
  title: string;
  description: string;
  category: string;
  priority: PriorityKey;
  dueTime: string;
  date: string;
  habitId: string | null;
}

export function TaskDialog({
  open,
  onOpenChange,
  task,
  date,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  task?: Task | null;
  date: string;
  onSubmit: (v: TaskFormValues) => Promise<void>;
}) {
  const [v, setV] = useState<TaskFormValues>(empty(date));
  const [saving, setSaving] = useState(false);
  const { data: habits } = useSWR<HabitWithStreak[]>(open ? "/api/habits" : null);

  // Formular beim Öffnen (bzw. Wechsel der Aufgabe) neu befüllen
  const [lastKey, setLastKey] = useState<string | null>(null);
  const key = `${open}-${task?.id ?? "new"}-${date}`;
  if (key !== lastKey) {
    setLastKey(key);
    if (open)
      setV(
      task
        ? {
            title: task.title,
            description: task.description ?? "",
            category: task.category,
            priority: task.priority,
            dueTime: task.dueTime ?? "",
            date: task.date,
            habitId: task.habitId,
          }
        : empty(date),
      );
  }

  const categories = Array.from(new Set([...TASK_CATEGORIES, v.category]));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{task ? "Aufgabe bearbeiten" : "Neue Aufgabe"}</DialogTitle>
          <DialogDescription>Titel, Kategorie, Priorität und optional eine Uhrzeit.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!v.title.trim()) return;
            setSaving(true);
            try {
              await onSubmit(v);
              onOpenChange(false);
            } finally {
              setSaving(false);
            }
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="t-title">Titel</Label>
            <Input id="t-title" autoFocus value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="z. B. 10 Seiten lesen" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="t-desc">Beschreibung</Label>
            <Textarea id="t-desc" value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} placeholder="Optional" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Kategorie</Label>
              <Select value={v.category} onValueChange={(category) => setV({ ...v, category })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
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
                      {PRIORITIES[p].short} · {PRIORITIES[p].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="t-date">Datum</Label>
              <Input id="t-date" type="date" value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="t-time">Fällig um</Label>
              <Input id="t-time" type="time" value={v.dueTime} onChange={(e) => setV({ ...v, dueTime: e.target.value })} />
            </div>
          </div>
          {habits && habits.length > 0 && (
            <div className="grid gap-2">
              <Label>Zählt für Gewohnheit (Streak)</Label>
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
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Abbrechen
            </Button>
            <Button type="submit" disabled={saving || !v.title.trim()}>
              {task ? "Speichern" : "Hinzufügen"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function empty(date: string): TaskFormValues {
  return { title: "", description: "", category: "Allgemein", priority: "MEDIUM", dueTime: "", date, habitId: null };
}
