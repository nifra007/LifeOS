"use client";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import { toast } from "sonner";
import { LibraryIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/page-header";
import { FavButton, LibraryToolbar } from "@/components/library-toolbar";
import { Markdown } from "@/components/markdown";
import { TagInput } from "@/components/tag-input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { api } from "@/lib/client";
import type { InformationT } from "@/lib/types";

export default function InformationPage() {
  const params = useSearchParams();
  const { data, mutate } = useSWR<InformationT[]>("/api/information");
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [filter, setFilter] = useState("all");
  const [favOnly, setFavOnly] = useState(false);
  const [editing, setEditing] = useState<InformationT | null>(null);
  const [open, setOpen] = useState(false);

  const topics = useMemo(() => Array.from(new Set((data ?? []).map((i) => i.topic))).sort((a, b) => a.localeCompare(b, "de")), [data]);
  const tags = useMemo(() => Array.from(new Set((data ?? []).flatMap((i) => i.tags))).sort(), [data]);

  const list = (data ?? []).filter((x) => {
    if (favOnly && !x.favorite) return false;
    if (filter !== "all") {
      if (filter.startsWith("#") ? !x.tags.includes(filter.slice(1)) : x.topic !== filter) return false;
    }
    const q = query.trim().toLowerCase();
    return !q || [x.title, x.content, x.topic, x.source ?? "", ...x.tags].some((s) => s.toLowerCase().includes(q));
  });
  const groups = topics.map((t) => ({ topic: t, items: list.filter((x) => x.topic === t) })).filter((g) => g.items.length > 0);

  const toggleFav = async (i: InformationT) => {
    mutate(data?.map((x) => (x.id === i.id ? { ...x, favorite: !x.favorite } : x)), { revalidate: false });
    await api.patch(`/api/information/${i.id}`, { favorite: !i.favorite });
  };
  const remove = async (i: InformationT) => {
    if (!confirm("Information löschen?")) return;
    await api.del(`/api/information/${i.id}`);
    mutate();
  };

  return (
    <>
      <PageHeader
        title="Informationen"
        description="Wissen, das du behalten willst – nach Themen sortiert."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <PlusIcon /> Information
          </Button>
        }
      />
      <LibraryToolbar
        query={query}
        onQuery={setQuery}
        filter={filter}
        onFilter={setFilter}
        filterOptions={[...topics, ...tags.map((t) => `#${t}`)]}
        filterLabel="Themen & Tags"
        favOnly={favOnly}
        onFavOnly={setFavOnly}
        count={list.length}
      />
      {!data ? (
        <Skeleton className="h-64" />
      ) : groups.length === 0 ? (
        <EmptyState
          icon={LibraryIcon}
          title={data.length === 0 ? "Noch keine Informationen" : "Keine Informationen gefunden"}
          description={data.length === 0 ? "Lege selbst welche an oder lass sie über den KI-Import einsortieren." : undefined}
        />
      ) : (
        <div className="grid gap-8">
          {groups.map((g) => (
            <section key={g.topic}>
              <h2 className="mb-3 flex items-baseline gap-2 text-sm font-semibold tracking-tight">
                {g.topic}
                <span className="text-xs font-normal text-muted-foreground tabular-nums">{g.items.length}</span>
              </h2>
              <div className="columns-1 gap-4 md:columns-2 xl:columns-3 [&>*]:mb-4">
                {g.items.map((i) => (
                  <Card key={i.id} className="break-inside-avoid gap-3">
                    <div className="flex items-start gap-1 px-5">
                      <h3 className="min-w-0 flex-1 font-medium leading-snug">{i.title}</h3>
                      <FavButton active={i.favorite} onClick={() => toggleFav(i)} />
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label="Aktionen">
                            <MoreHorizontalIcon />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onSelect={() => {
                              setEditing(i);
                              setOpen(true);
                            }}
                          >
                            <PencilIcon /> Bearbeiten
                          </DropdownMenuItem>
                          <DropdownMenuItem variant="destructive" onSelect={() => remove(i)}>
                            <Trash2Icon /> Löschen
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <div className="px-5 text-sm leading-relaxed text-muted-foreground">
                      <Markdown content={i.content} />
                    </div>
                    {(i.source || i.tags.length > 0) && (
                      <div className="flex flex-wrap items-center gap-1 px-5">
                        {i.source && <span className="mr-1 text-xs text-muted-foreground">Quelle: {i.source}</span>}
                        {i.tags.map((t) => (
                          <button key={t} onClick={() => setFilter(`#${t}`)}>
                            <Badge variant="outline">#{t}</Badge>
                          </button>
                        ))}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      <InformationDialog open={open} onOpenChange={setOpen} editing={editing} topics={topics} onSaved={() => mutate()} />
    </>
  );
}

function InformationDialog({
  open,
  onOpenChange,
  editing,
  topics,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: InformationT | null;
  topics: string[];
  onSaved: () => void;
}) {
  const blank = { topic: "", title: "", content: "", source: "", tags: [] as string[], favorite: false };
  const [v, setV] = useState(blank);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const key = `${open}-${editing?.id ?? "new"}`;
  if (key !== lastKey) {
    setLastKey(key);
    if (open)
      setV(
        editing
          ? { topic: editing.topic, title: editing.title, content: editing.content, source: editing.source ?? "", tags: editing.tags, favorite: editing.favorite }
          : blank,
      );
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...v, topic: v.topic.trim() || "Allgemein", source: v.source || null };
    if (editing) await api.patch(`/api/information/${editing.id}`, payload);
    else await api.post("/api/information", payload);
    toast.success("Gespeichert");
    onSaved();
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Information bearbeiten" : "Neue Information"}</DialogTitle>
          <DialogDescription>Thema, Überschrift und Inhalt (Markdown möglich).</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="i-topic">Thema</Label>
              <Input id="i-topic" list="i-topics" value={v.topic} onChange={(e) => setV({ ...v, topic: e.target.value })} placeholder="z. B. Ernährung" />
              <datalist id="i-topics">
                {topics.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="i-source">Quelle</Label>
              <Input id="i-source" value={v.source} onChange={(e) => setV({ ...v, source: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="i-title">Überschrift</Label>
            <Input id="i-title" required value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="i-content">Inhalt</Label>
            <Textarea id="i-content" required value={v.content} onChange={(e) => setV({ ...v, content: e.target.value })} className="min-h-32" />
          </div>
          <div className="grid gap-2">
            <Label>Tags</Label>
            <TagInput value={v.tags} onChange={(tags) => setV({ ...v, tags })} />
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
