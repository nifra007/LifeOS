"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CircleCheckBigIcon, PlusIcon } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/page-header";
import { DateNav } from "@/components/date-nav";
import { CompletionStats } from "@/components/completion-stats";
import { QuickAdd } from "@/components/tasks/quick-add";
import { TaskItem } from "@/components/tasks/task-item";
import { TaskDialog } from "@/components/tasks/task-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTasks } from "@/hooks/use-tasks";
import { useToday } from "@/hooks/use-today";
import { isDayKey } from "@/lib/dates";
import { pct } from "@/lib/utils";

export default function TodayPage() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const today = useToday();
  const q = params.get("date");
  const date = isDayKey(q) ? q : today;
  const setDate = (d: string) => router.replace(d === today ? pathname : `${pathname}?date=${d}`, { scroll: false });

  const { tasks, isLoading, actions, create, dialog, openNew } = useTasks(date);
  const open = tasks?.filter((t) => !t.completed) ?? [];
  const done = tasks?.filter((t) => t.completed) ?? [];

  // Offene Aufgaben nach Kategorie gruppieren
  const groups = open.reduce<Record<string, typeof open>>((acc, t) => {
    (acc[t.category] ??= []).push(t);
    return acc;
  }, {});

  return (
    <>
      <PageHeader
        title="Daily Checklist"
        description={tasks ? `${done.length} von ${tasks.length} erledigt · ${pct(done.length, tasks.length)}%` : "Lade…"}
        actions={
          <>
            <DateNav date={date} onChange={setDate} />
            <Button size="sm" onClick={openNew}>
              <PlusIcon /> Aufgabe
            </Button>
          </>
        }
      />

      <CompletionStats date={date} />

      <div className="mt-6 grid gap-4">
        <QuickAdd onAdd={create} onOpenDetails={openNew} />

        {isLoading && !tasks ? (
          <Card className="gap-2 p-3">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </Card>
        ) : tasks && tasks.length === 0 ? (
          <EmptyState
            icon={CircleCheckBigIcon}
            title="Noch nichts geplant"
            description="Füge Aufgaben hinzu oder lege wiederkehrende Aufgaben an – sie erscheinen automatisch, sobald sie fällig sind."
          />
        ) : (
          <>
            {Object.entries(groups).map(([cat, list]) => (
              <Card key={cat} className="gap-1 py-3">
                <div className="flex items-center justify-between px-4 pb-1">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{cat}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{list.length}</span>
                </div>
                <div className="px-1.5">
                  {list.map((t) => (
                    <TaskItem key={t.id} task={t} {...actions} />
                  ))}
                </div>
              </Card>
            ))}
            {open.length === 0 && tasks && tasks.length > 0 && (
              <div className="rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/5 px-4 py-6 text-center text-sm">
                🎉 Alles erledigt – starker Tag!
              </div>
            )}
            {done.length > 0 && (
              <Card className="gap-1 py-3">
                <div className="px-4 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Erledigt · {done.length}
                </div>
                <div className="px-1.5">
                  {done.map((t) => (
                    <TaskItem key={t.id} task={t} {...actions} />
                  ))}
                </div>
              </Card>
            )}
          </>
        )}
      </div>

      <TaskDialog {...dialog} />
    </>
  );
}
