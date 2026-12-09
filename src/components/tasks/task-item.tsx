"use client";
import { useState } from "react";
import {
  ArrowRightIcon,
  CalendarIcon,
  ClockIcon,
  CopyIcon,
  MoreHorizontalIcon,
  PencilIcon,
  RepeatIcon,
  Trash2Icon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { addDays } from "@/lib/dates";
import { PRIORITIES } from "@/lib/constants";
import type { Task } from "@/lib/types";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface TaskActions {
  onToggle: (t: Task) => void;
  onEdit: (t: Task) => void;
  onDuplicate: (t: Task, date?: string) => void;
  onMove: (t: Task, date: string) => void;
  onDelete: (t: Task) => void;
}

export function TaskItem({ task, compact, ...a }: { task: Task; compact?: boolean } & TaskActions) {
  const [pickDate, setPickDate] = useState(false);
  const prio = PRIORITIES[task.priority];
  return (
    <div
      className={cn(
        "group flex items-start gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-accent/50",
        task.completed && "opacity-60",
      )}
    >
      <Checkbox
        checked={task.completed}
        onCheckedChange={() => a.onToggle(task)}
        className={cn("mt-0.5", !task.completed && task.priority === "URGENT" && "border-red-500", !task.completed && task.priority === "HIGH" && "border-orange-500")}
        aria-label={task.completed ? "Als offen markieren" : "Als erledigt markieren"}
      />
      <button className="min-w-0 flex-1 text-left" onClick={() => a.onEdit(task)}>
        <div className={cn("text-sm leading-5 font-medium", task.completed && "text-muted-foreground line-through")}>{task.title}</div>
        {!compact && task.description && <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{task.description}</div>}
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          {task.dueTime && (
            <Badge variant="outline">
              <ClockIcon /> {task.dueTime}
            </Badge>
          )}
          <Badge variant="outline">{task.category}</Badge>
          {task.priority !== "MEDIUM" && <Badge className={prio.className}>{prio.label}</Badge>}
          {task.recurringTaskId && (
            <Badge variant="outline" title="Wiederkehrend">
              <RepeatIcon />
            </Badge>
          )}
          {task.habit && <Badge variant="soft">{task.habit.icon} {task.habit.name}</Badge>}
        </div>
      </button>
      {pickDate ? (
        <input
          type="date"
          autoFocus
          defaultValue={task.date}
          onBlur={() => setPickDate(false)}
          onChange={(e) => {
            if (e.target.value) a.onMove(task, e.target.value);
            setPickDate(false);
          }}
          className="h-8 rounded-md border bg-card px-2 text-xs"
        />
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 data-[state=open]:opacity-100" aria-label="Aktionen">
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => a.onEdit(task)}>
              <PencilIcon /> Bearbeiten
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => a.onDuplicate(task)}>
              <CopyIcon /> Duplizieren
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <ArrowRightIcon /> Verschieben
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem onSelect={() => a.onMove(task, addDays(task.date, 1))}>Auf morgen</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => a.onMove(task, addDays(task.date, 7))}>In einer Woche</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setTimeout(() => setPickDate(true), 50)}>
                  <CalendarIcon /> Datum wählen…
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuItem onSelect={() => a.onDuplicate(task, addDays(task.date, 1))}>
              <CopyIcon /> Kopie für morgen
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => a.onDelete(task)}>
              <Trash2Icon /> Löschen
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
