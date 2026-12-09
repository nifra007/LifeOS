"use client";
import { useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { PRIORITY_ORDER } from "@/lib/constants";
import type { Task } from "@/lib/types";
import type { TaskFormValues } from "@/components/tasks/task-dialog";
import type { TaskActions } from "@/components/tasks/task-item";

export function sortTasks(tasks: Task[]) {
  return [...tasks].sort(
    (a, b) =>
      Number(a.completed) - Number(b.completed) ||
      PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
      (a.dueTime ?? "99").localeCompare(b.dueTime ?? "99") ||
      a.sortOrder - b.sortOrder,
  );
}

/** Tagescheckliste inkl. optimistischer Mutationen. */
export function useTasks(date: string) {
  const key = `/api/tasks?date=${date}`;
  const { data, mutate, isLoading } = useSWR<Task[]>(key);
  const { mutate: globalMutate } = useSWRConfig();
  const [editing, setEditing] = useState<Task | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Statistiken / Dashboard nach jeder Änderung auffrischen
  const refreshRelated = () =>
    globalMutate((k) => typeof k === "string" && (k.startsWith("/api/stats") || k.startsWith("/api/dashboard") || k.startsWith("/api/habits")));

  const optimistic = async (update: (list: Task[]) => Task[], run: () => Promise<unknown>) => {
    await mutate(
      async () => {
        await run();
        return undefined;
      },
      { optimisticData: (cur) => update(cur ?? []), rollbackOnError: true, populateCache: false, revalidate: true },
    ).catch(() => {});
    refreshRelated();
  };

  const actions: TaskActions = {
    onToggle: (t) =>
      optimistic(
        (l) => l.map((x) => (x.id === t.id ? { ...x, completed: !x.completed } : x)),
        () => api.patch(`/api/tasks/${t.id}`, { completed: !t.completed }),
      ),
    onEdit: (t) => {
      setEditing(t);
      setDialogOpen(true);
    },
    onDuplicate: async (t, d) => {
      await api.post(`/api/tasks/${t.id}/duplicate`, { date: d });
      toast.success(d && d !== t.date ? "Kopie angelegt" : "Dupliziert");
      mutate();
      refreshRelated();
    },
    onMove: (t, d) =>
      optimistic(
        (l) => l.filter((x) => x.id !== t.id),
        async () => {
          await api.patch(`/api/tasks/${t.id}`, { date: d });
          toast.success(`Verschoben auf ${d.split("-").reverse().join(".")}`);
        },
      ),
    onDelete: (t) =>
      optimistic(
        (l) => l.filter((x) => x.id !== t.id),
        () => api.del(`/api/tasks/${t.id}`),
      ),
  };

  const create = async (title: string, extra: Partial<TaskFormValues> = {}) => {
    await optimistic(
      (l) => [
        ...l,
        {
          id: `tmp-${Date.now()}`,
          title,
          date,
          category: extra.category ?? "Allgemein",
          priority: extra.priority ?? "MEDIUM",
          completed: false,
          sortOrder: 9999,
          description: null,
          dueTime: null,
          completedAt: null,
          recurringTaskId: null,
          habitId: null,
          userId: "",
          createdAt: "",
          updatedAt: "",
        } as Task,
      ],
      () => api.post("/api/tasks", { date, title, ...extra }),
    );
  };

  const submitDialog = async (v: TaskFormValues) => {
    const payload = {
      title: v.title,
      description: v.description || null,
      category: v.category,
      priority: v.priority,
      dueTime: v.dueTime || null,
      date: v.date,
      habitId: v.habitId,
    };
    if (editing) await api.patch(`/api/tasks/${editing.id}`, payload);
    else await api.post("/api/tasks", payload);
    mutate();
    refreshRelated();
  };

  return {
    tasks: data ? sortTasks(data) : undefined,
    isLoading,
    actions,
    create,
    dialog: {
      open: dialogOpen,
      onOpenChange: (o: boolean) => {
        setDialogOpen(o);
        if (!o) setEditing(null);
      },
      task: editing,
      date,
      onSubmit: submitDialog,
    },
    openNew: () => {
      setEditing(null);
      setDialogOpen(true);
    },
  };
}
