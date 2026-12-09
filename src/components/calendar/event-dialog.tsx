"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/lib/client";
import { localKey } from "@/lib/dates";
import { EVENT_CATEGORIES, EVENT_COLORS, RECURRENCES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { CalendarEvent } from "@/lib/types";

type Rec = keyof typeof RECURRENCES;

export interface EventDraft {
  start: Date;
  end: Date;
  allDay: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");
const toLocalInput = (d: Date) => `${localKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const fromDateKey = (k: string) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const CATEGORY_COLORS: Record<string, string> = {
  Gym: "#f97316",
  Arbeit: "#3b82f6",
  Studium: "#14b8a6",
  Arzttermin: "#ef4444",
  Privat: "#6366f1",
  Sozial: "#ec4899",
};

export function EventDialog({
  open,
  onOpenChange,
  event,
  draft,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  event: CalendarEvent | null;
  draft: EventDraft | null;
  onSaved: () => void;
}) {
  const init = () => {
    const start = event ? new Date(event.start) : draft?.start ?? new Date();
    const end = event ? new Date(event.end) : draft?.end ?? new Date(start.getTime() + 3600_000);
    const allDay = event?.allDay ?? draft?.allDay ?? false;
    const endIncl = allDay ? new Date(end.getTime() - 86_400_000) : end;
    return {
      title: event?.title ?? "",
      description: event?.description ?? "",
      category: event?.category ?? "Allgemein",
      color: event?.color ?? "#6366f1",
      allDay,
      startDate: localKey(start),
      endDate: localKey(endIncl < start ? start : endIncl),
      startDT: toLocalInput(start),
      endDT: toLocalInput(end),
      recurrence: (event?.recurrence ?? "NONE") as Rec,
      recurrenceEnd: event?.recurrenceEnd ? localKey(new Date(event.recurrenceEnd)) : "",
    };
  };
  const [v, setV] = useState(init);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const key = `${open}-${event?.id ?? "new"}-${draft?.start.getTime()}`;
  if (key !== lastKey) {
    setLastKey(key);
    if (open) setV(init());
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    let start: Date, end: Date;
    if (v.allDay) {
      start = fromDateKey(v.startDate);
      end = fromDateKey(v.endDate < v.startDate ? v.startDate : v.endDate);
      end.setDate(end.getDate() + 1);
    } else {
      start = new Date(v.startDT);
      end = new Date(v.endDT);
      if (end <= start) end = new Date(start.getTime() + 3600_000);
    }
    const recurrenceEnd = v.recurrence !== "NONE" && v.recurrenceEnd ? fromDateKey(v.recurrenceEnd) : null;
    if (recurrenceEnd) recurrenceEnd.setHours(23, 59, 59);
    const payload = {
      title: v.title,
      description: v.description || null,
      category: v.category,
      color: v.color,
      allDay: v.allDay,
      start: start.toISOString(),
      end: end.toISOString(),
      recurrence: v.recurrence,
      recurrenceEnd: recurrenceEnd?.toISOString() ?? null,
    };
    if (event) await api.patch(`/api/events/${event.id}`, payload);
    else await api.post("/api/events", payload);
    toast.success(event ? "Termin gespeichert" : "Termin angelegt");
    onSaved();
    onOpenChange(false);
  };

  const remove = async () => {
    if (!event) return;
    if (!confirm(event.recurrence !== "NONE" ? "Gesamte Terminserie löschen?" : "Termin löschen?")) return;
    await api.del(`/api/events/${event.id}`);
    onSaved();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{event ? "Termin bearbeiten" : "Neuer Termin"}</DialogTitle>
          <DialogDescription>{event?.recurrence && event.recurrence !== "NONE" ? "Änderungen gelten für die gesamte Serie." : "Titel, Zeit, Farbe und optional eine Wiederholung."}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="e-title">Titel</Label>
            <Input id="e-title" required autoFocus value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="z. B. Gym" />
          </div>
          <div className="flex items-center justify-between rounded-lg border px-3 py-2">
            <Label htmlFor="e-allday">Ganztägig</Label>
            <Switch id="e-allday" checked={v.allDay} onCheckedChange={(allDay) => setV({ ...v, allDay })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Beginn</Label>
              {v.allDay ? (
                <Input type="date" value={v.startDate} onChange={(e) => setV({ ...v, startDate: e.target.value })} required />
              ) : (
                <Input type="datetime-local" value={v.startDT} onChange={(e) => {
                  const ns = new Date(e.target.value);
                  const dur = new Date(v.endDT).getTime() - new Date(v.startDT).getTime();
                  setV({ ...v, startDT: e.target.value, endDT: isNaN(ns.getTime()) ? v.endDT : toLocalInput(new Date(ns.getTime() + Math.max(dur, 900_000))) });
                }} required />
              )}
            </div>
            <div className="grid gap-2">
              <Label>Ende</Label>
              {v.allDay ? (
                <Input type="date" value={v.endDate} onChange={(e) => setV({ ...v, endDate: e.target.value })} required />
              ) : (
                <Input type="datetime-local" value={v.endDT} onChange={(e) => setV({ ...v, endDT: e.target.value })} required />
              )}
            </div>
            <div className="grid gap-2">
              <Label>Kategorie</Label>
              <Select value={v.category} onValueChange={(category) => setV({ ...v, category, color: CATEGORY_COLORS[category] ?? v.color })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from(new Set([...EVENT_CATEGORIES, v.category])).map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Wiederholung</Label>
              <Select value={v.recurrence} onValueChange={(r) => setV({ ...v, recurrence: r as Rec })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(RECURRENCES) as Rec[]).map((r) => (
                    <SelectItem key={r} value={r}>
                      {RECURRENCES[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {v.recurrence !== "NONE" && (
              <div className="col-span-2 grid gap-2">
                <Label htmlFor="e-until">Wiederholen bis (optional)</Label>
                <Input id="e-until" type="date" value={v.recurrenceEnd} onChange={(e) => setV({ ...v, recurrenceEnd: e.target.value })} />
              </div>
            )}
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
          <div className="grid gap-2">
            <Label htmlFor="e-desc">Beschreibung</Label>
            <Textarea id="e-desc" value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} className="min-h-16" />
          </div>
          <DialogFooter className="sm:justify-between">
            {event ? (
              <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" onClick={remove}>
                <Trash2Icon /> Löschen
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Abbrechen
              </Button>
              <Button type="submit">Speichern</Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
