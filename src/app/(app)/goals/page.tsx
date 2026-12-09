"use client";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import { toast } from "sonner";
import { CalendarIcon, ChevronRightIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, TargetIcon, Trash2Icon, CornerDownRightIcon } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/lib/client";
import { GOAL_LEVEL_ORDER, GOAL_LEVELS, GOAL_STATUS, type GoalLevelKey, type GoalStatusKey } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { GoalT } from "@/lib/types";

const LEVEL_SINGULAR: Record<GoalLevelKey, string> = { YEAR: "Jahresziel", QUARTER: "Quartalsziel", MONTH: "Monatsziel", WEEK: "Wochenziel", DAY: "Tagesziel" };

export default function GoalsPage() {
  const params = useSearchParams();
  const focus = params.get("focus");
  const { data, mutate } = useSWR<GoalT[]>("/api/goals");
  const [editing, setEditing] = useState<GoalT | null>(null);
  const [dialog, setDialog] = useState<{ open: boolean; level: GoalLevelKey; parentId: string | null }>({ open: false, level: "YEAR", parentId: null });
  const [hideDone, setHideDone] = useState(false);

  const byId = useMemo(() => new Map((data ?? []).map((g) => [g.id, g])), [data]);
  const children = useMemo(() => {
    const m = new Map<string | null, GoalT[]>();
    for (const g of data ?? []) {
      const k = g.parentId && byId.has(g.parentId) ? g.parentId : null;
      m.set(k, [...(m.get(k) ?? []), g]);
    }
    for (const list of m.values()) list.sort((a, b) => GOAL_LEVEL_ORDER.indexOf(a.level) - GOAL_LEVEL_ORDER.indexOf(b.level) || (a.targetDate ?? "").localeCompare(b.targetDate ?? ""));
    return m;
  }, [data, byId]);

  useEffect(() => {
    if (focus && data) document.getElementById(`goal-${focus}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focus, data]);

  const visible = (g: GoalT) => !hideDone || (g.status !== "COMPLETED" && g.status !== "ABANDONED");

  const actions: GoalActions = {
    edit: (g) => {
      setEditing(g);
      setDialog({ open: true, level: g.level, parentId: g.parentId });
    },
    addChild: (g) => {
      const next = GOAL_LEVEL_ORDER[Math.min(GOAL_LEVEL_ORDER.indexOf(g.level) + 1, 4)];
      setEditing(null);
      setDialog({ open: true, level: next, parentId: g.id });
    },
    progress: async (g, progress) => {
      mutate(data?.map((x) => (x.id === g.id ? { ...x, progress, status: progress === 100 ? "COMPLETED" : x.status === "NOT_STARTED" && progress > 0 ? "IN_PROGRESS" : x.status } : x)), { revalidate: false });
      await api.patch(`/api/goals/${g.id}`, { progress, ...(g.status === "NOT_STARTED" && progress > 0 && progress < 100 ? { status: "IN_PROGRESS" } : {}) });
      mutate();
    },
    status: async (g, status) => {
      await api.patch(`/api/goals/${g.id}`, { status });
      mutate();
    },
    remove: async (g) => {
      if (!confirm(`Ziel „${g.title}“ löschen? Unterziele bleiben erhalten.`)) return;
      await api.del(`/api/goals/${g.id}`);
      mutate();
    },
  };

  const stats = GOAL_LEVEL_ORDER.map((l) => {
    const list = (data ?? []).filter((g) => g.level === l && g.status !== "ABANDONED");
    return { l, count: list.length, avg: list.length ? Math.round(list.reduce((a, g) => a + g.progress, 0) / list.length) : 0 };
  });

  return (
    <>
      <PageHeader
        title="Ziele"
        description="Vom Jahresziel bis zur Tagesaufgabe – alles hängt zusammen."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setHideDone(!hideDone)}>
              {hideDone ? "Alle zeigen" : "Erledigte ausblenden"}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setDialog({ open: true, level: "YEAR", parentId: null });
              }}
            >
              <PlusIcon /> Ziel
            </Button>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {stats.map((s) => (
          <Card key={s.l} className="gap-2 py-4">
            <div className="px-4 text-xs text-muted-foreground">{GOAL_LEVELS[s.l]}</div>
            <div className="flex items-baseline justify-between px-4">
              <span className="text-xl font-semibold tabular-nums">{s.avg}%</span>
              <span className="text-xs text-muted-foreground">{s.count} {s.count === 1 ? "Ziel" : "Ziele"}</span>
            </div>
            <div className="px-4">
              <Progress value={s.avg} />
            </div>
          </Card>
        ))}
      </div>

      {!data ? (
        <Skeleton className="h-80" />
      ) : data.length === 0 ? (
        <EmptyState icon={TargetIcon} title="Noch keine Ziele" description="Starte mit einem Jahresziel und brich es in Quartals-, Monats- und Wochenziele herunter." />
      ) : (
        <Tabs defaultValue="tree">
          <TabsList className="mb-4 w-full overflow-x-auto sm:w-fit">
            <TabsTrigger value="tree">Hierarchie</TabsTrigger>
            {GOAL_LEVEL_ORDER.map((l) => (
              <TabsTrigger key={l} value={l}>
                {{ YEAR: "Jahr", QUARTER: "Quartal", MONTH: "Monat", WEEK: "Woche", DAY: "Tag" }[l]}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="tree">
            <Card className="gap-0 py-2">
              {(children.get(null) ?? []).filter(visible).map((g) => (
                <GoalNode key={g.id} goal={g} depth={0} childrenMap={children} visible={visible} actions={actions} focus={focus} />
              ))}
            </Card>
          </TabsContent>
          {GOAL_LEVEL_ORDER.map((l) => {
            const list = data.filter((g) => g.level === l && visible(g));
            return (
              <TabsContent key={l} value={l}>
                {list.length === 0 ? (
                  <EmptyState title={`Keine ${GOAL_LEVELS[l]}`} />
                ) : (
                  <div className="grid gap-3 md:grid-cols-2">
                    {list.map((g) => (
                      <Card key={g.id} className="gap-0 py-2">
                        {g.parentId && byId.get(g.parentId) && (
                          <div className="flex items-center gap-1 px-5 pt-2 text-[11px] text-muted-foreground">
                            <CornerDownRightIcon className="size-3" /> {byId.get(g.parentId)!.title}
                          </div>
                        )}
                        <GoalRow goal={g} actions={actions} childCount={children.get(g.id)?.length ?? 0} />
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
            );
          })}
        </Tabs>
      )}

      <GoalDialog
        open={dialog.open}
        onOpenChange={(o) => setDialog({ ...dialog, open: o })}
        editing={editing}
        defaultLevel={dialog.level}
        defaultParent={dialog.parentId}
        goals={data ?? []}
        onSaved={() => mutate()}
      />
    </>
  );
}

interface GoalActions {
  edit: (g: GoalT) => void;
  addChild: (g: GoalT) => void;
  progress: (g: GoalT, p: number) => void;
  status: (g: GoalT, s: GoalStatusKey) => void;
  remove: (g: GoalT) => void;
}

function GoalNode({
  goal,
  depth,
  childrenMap,
  visible,
  actions,
  focus,
}: {
  goal: GoalT;
  depth: number;
  childrenMap: Map<string | null, GoalT[]>;
  visible: (g: GoalT) => boolean;
  actions: GoalActions;
  focus: string | null;
}) {
  const kids = (childrenMap.get(goal.id) ?? []).filter(visible);
  const [open, setOpen] = useState(true);
  return (
    <div className={cn(depth > 0 && "border-l border-dashed", depth > 0 && "ml-6 sm:ml-8")}>
      <div className={cn("flex items-start", focus === goal.id && "rounded-lg bg-primary/5")} id={`goal-${goal.id}`}>
        <button
          onClick={() => setOpen(!open)}
          className={cn("mt-4 ml-2 grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent", kids.length === 0 && "invisible")}
          aria-label={open ? "Einklappen" : "Ausklappen"}
        >
          <ChevronRightIcon className={cn("size-3.5 transition-transform", open && "rotate-90")} />
        </button>
        <div className="min-w-0 flex-1">
          <GoalRow goal={goal} actions={actions} childCount={kids.length} childAvg={kids.length ? Math.round(kids.reduce((a, k) => a + k.progress, 0) / kids.length) : null} />
        </div>
      </div>
      {open && kids.map((k) => <GoalNode key={k.id} goal={k} depth={depth + 1} childrenMap={childrenMap} visible={visible} actions={actions} focus={focus} />)}
    </div>
  );
}

function GoalRow({ goal: g, actions, childCount, childAvg }: { goal: GoalT; actions: GoalActions; childCount: number; childAvg?: number | null }) {
  const [draft, setDraft] = useState<number | null>(null);
  const st = GOAL_STATUS[g.status];
  const value = draft ?? g.progress;
  const overdue = g.targetDate && g.status !== "COMPLETED" && g.targetDate < new Date().toISOString().slice(0, 10);
  return (
    <div className="group px-3 py-3 sm:px-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn("font-medium", g.status === "COMPLETED" && "text-muted-foreground line-through")}>{g.title}</span>
            <span className={cn("rounded px-1.5 py-0.5 text-[11px] font-medium", st.className)}>{st.label}</span>
          </div>
          {g.description && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{g.description}</p>}
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
            <span>{LEVEL_SINGULAR[g.level]}</span>
            {g.targetDate && (
              <span className={cn("flex items-center gap-1", overdue && "text-destructive")}>
                <CalendarIcon className="size-3" /> {g.targetDate.split("-").reverse().join(".")}
              </span>
            )}
            {childCount > 0 && (
              <span>
                {childCount} Unterziel{childCount > 1 ? "e" : ""}
                {childAvg != null && ` · Ø ${childAvg}%`}
              </span>
            )}
          </div>
        </div>
        <span className="text-sm font-semibold tabular-nums">{value}%</span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="-mt-1" aria-label="Aktionen">
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => actions.edit(g)}>
              <PencilIcon /> Bearbeiten
            </DropdownMenuItem>
            {g.level !== "DAY" && (
              <DropdownMenuItem onSelect={() => actions.addChild(g)}>
                <PlusIcon /> Unterziel hinzufügen
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            {(Object.keys(GOAL_STATUS) as GoalStatusKey[])
              .filter((s) => s !== g.status)
              .map((s) => (
                <DropdownMenuItem key={s} onSelect={() => actions.status(g, s)}>
                  → {GOAL_STATUS[s].label}
                </DropdownMenuItem>
              ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => actions.remove(g)}>
              <Trash2Icon /> Löschen
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="mt-2.5">
        <Slider
          min={0}
          max={100}
          step={5}
          value={[value]}
          onValueChange={([v]) => setDraft(v)}
          onValueCommit={([v]) => {
            setDraft(null);
            actions.progress(g, v);
          }}
          aria-label="Fortschritt"
        />
      </div>
    </div>
  );
}

function GoalDialog({
  open,
  onOpenChange,
  editing,
  defaultLevel,
  defaultParent,
  goals,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: GoalT | null;
  defaultLevel: GoalLevelKey;
  defaultParent: string | null;
  goals: GoalT[];
  onSaved: () => void;
}) {
  const blank = { title: "", description: "", level: defaultLevel, status: "NOT_STARTED" as GoalStatusKey, progress: 0, targetDate: "", parentId: defaultParent };
  const [v, setV] = useState(blank);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const key = `${open}-${editing?.id ?? "new"}-${defaultLevel}-${defaultParent}`;
  if (key !== lastKey) {
    setLastKey(key);
    if (open)
      setV(
        editing
          ? {
              title: editing.title,
              description: editing.description ?? "",
              level: editing.level,
              status: editing.status,
              progress: editing.progress,
              targetDate: editing.targetDate ?? "",
              parentId: editing.parentId,
            }
          : blank,
      );
  }
  const parentOptions = goals.filter((g) => GOAL_LEVEL_ORDER.indexOf(g.level) < GOAL_LEVEL_ORDER.indexOf(v.level) && g.id !== editing?.id);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...v, description: v.description || null, targetDate: v.targetDate || null };
    if (editing) await api.patch(`/api/goals/${editing.id}`, payload);
    else await api.post("/api/goals", payload);
    toast.success("Gespeichert");
    onSaved();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Ziel bearbeiten" : "Neues Ziel"}</DialogTitle>
          <DialogDescription>Ordne es einem übergeordneten Ziel zu, um die Hierarchie aufzubauen.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="g-title">Titel</Label>
            <Input id="g-title" required value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="g-desc">Beschreibung</Label>
            <Textarea id="g-desc" value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} className="min-h-16" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Ebene</Label>
              <Select value={v.level} onValueChange={(l) => setV({ ...v, level: l as GoalLevelKey, parentId: null })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GOAL_LEVEL_ORDER.map((l) => (
                    <SelectItem key={l} value={l}>
                      {LEVEL_SINGULAR[l]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Status</Label>
              <Select value={v.status} onValueChange={(s) => setV({ ...v, status: s as GoalStatusKey, progress: s === "COMPLETED" ? 100 : v.progress })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(GOAL_STATUS) as GoalStatusKey[]).map((s) => (
                    <SelectItem key={s} value={s}>
                      {GOAL_STATUS[s].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="g-date">Zieltermin</Label>
              <Input id="g-date" type="date" value={v.targetDate} onChange={(e) => setV({ ...v, targetDate: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>Fortschritt · {v.progress}%</Label>
              <Slider className="h-9" min={0} max={100} step={5} value={[v.progress]} onValueChange={([p]) => setV({ ...v, progress: p })} />
            </div>
          </div>
          {v.level !== "YEAR" && (
            <div className="grid gap-2">
              <Label>Übergeordnetes Ziel</Label>
              <Select value={v.parentId ?? "none"} onValueChange={(p) => setV({ ...v, parentId: p === "none" ? null : p })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Keines</SelectItem>
                  {parentOptions.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {LEVEL_SINGULAR[g.level]}: {g.title}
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
            <Button type="submit">Speichern</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
