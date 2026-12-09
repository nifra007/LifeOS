"use client";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import { toast } from "sonner";
import { CompassIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/page-header";
import { FavButton, LibraryToolbar } from "@/components/library-toolbar";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/lib/client";
import { PRINCIPLE_CATEGORIES } from "@/lib/constants";
import type { PrincipleT } from "@/lib/types";

export default function PrinciplesPage() {
  const params = useSearchParams();
  const { data, mutate } = useSWR<PrincipleT[]>("/api/principles");
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [filter, setFilter] = useState("all");
  const [favOnly, setFavOnly] = useState(false);
  const [editing, setEditing] = useState<PrincipleT | null>(null);
  const [open, setOpen] = useState(false);

  const categories = useMemo(() => Array.from(new Set([...PRINCIPLE_CATEGORIES, ...(data ?? []).map((p) => p.category)])), [data]);
  const tags = useMemo(() => Array.from(new Set((data ?? []).flatMap((p) => p.tags))).sort(), [data]);
  const filterOptions = [...categories, ...tags.map((t) => `#${t}`)];

  const list = (data ?? []).filter((p) => {
    if (favOnly && !p.favorite) return false;
    if (filter !== "all") {
      if (filter.startsWith("#") ? !p.tags.includes(filter.slice(1)) : p.category !== filter) return false;
    }
    const q = query.trim().toLowerCase();
    return !q || [p.title, p.description, p.category, p.source ?? "", ...p.tags].some((x) => x.toLowerCase().includes(q));
  });

  const toggleFav = async (p: PrincipleT) => {
    mutate(data?.map((x) => (x.id === p.id ? { ...x, favorite: !x.favorite } : x)), { revalidate: false });
    await api.patch(`/api/principles/${p.id}`, { favorite: !p.favorite });
  };
  const remove = async (p: PrincipleT) => {
    if (!confirm(`Prinzip „${p.title}“ löschen?`)) return;
    await api.del(`/api/principles/${p.id}`);
    mutate();
  };

  return (
    <>
      <PageHeader
        title="Prinzipien"
        description="Deine Leitlinien für Leben und Arbeit – inspiriert von Ray Dalios „Principles“."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <PlusIcon /> Prinzip
          </Button>
        }
      />
      <LibraryToolbar
        query={query}
        onQuery={setQuery}
        filter={filter}
        onFilter={setFilter}
        filterOptions={filterOptions}
        filterLabel="Kategorien & Tags"
        favOnly={favOnly}
        onFavOnly={setFavOnly}
        count={list.length}
      />
      {!data ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : list.length === 0 ? (
        <EmptyState icon={CompassIcon} title="Keine Prinzipien gefunden" description="Passe Suche oder Filter an – oder lege ein neues Prinzip an." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((p) => (
            <Card key={p.id} className="group gap-3">
              <div className="flex items-start gap-2 px-5">
                <h3 className="flex-1 leading-snug font-semibold">{p.title}</h3>
                <FavButton active={p.favorite} onClick={() => toggleFav(p)} />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" className="-mt-1" aria-label="Aktionen">
                      <MoreHorizontalIcon />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onSelect={() => {
                        setEditing(p);
                        setOpen(true);
                      }}
                    >
                      <PencilIcon /> Bearbeiten
                    </DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" onSelect={() => remove(p)}>
                      <Trash2Icon /> Löschen
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <p className="px-5 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{p.description}</p>
              <div className="mt-auto flex flex-wrap items-center gap-1.5 px-5">
                <Badge variant="soft">{p.category}</Badge>
                {p.tags.map((t) => (
                  <button key={t} onClick={() => setFilter(`#${t}`)}>
                    <Badge variant="outline">#{t}</Badge>
                  </button>
                ))}
                {p.source && <span className="ml-auto text-[11px] text-muted-foreground">{p.source}</span>}
              </div>
            </Card>
          ))}
        </div>
      )}
      <PrincipleDialog open={open} onOpenChange={setOpen} editing={editing} categories={categories} onSaved={() => mutate()} />
    </>
  );
}

function PrincipleDialog({
  open,
  onOpenChange,
  editing,
  categories,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: PrincipleT | null;
  categories: string[];
  onSaved: () => void;
}) {
  const blank = { title: "", description: "", category: "Leben", source: "Ray Dalio – Principles", tags: [] as string[], favorite: false };
  const [v, setV] = useState(blank);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const key = `${open}-${editing?.id ?? "new"}`;
  if (key !== lastKey) {
    setLastKey(key);
    if (open)
      setV(
        editing
          ? { title: editing.title, description: editing.description, category: editing.category, source: editing.source ?? "", tags: editing.tags, favorite: editing.favorite }
          : blank,
      );
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...v, source: v.source || null };
    if (editing) await api.patch(`/api/principles/${editing.id}`, payload);
    else await api.post("/api/principles", payload);
    toast.success("Gespeichert");
    onSaved();
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Prinzip bearbeiten" : "Neues Prinzip"}</DialogTitle>
          <DialogDescription>Formuliere es so, dass es dir in einer konkreten Situation hilft.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="p-title">Titel</Label>
            <Input id="p-title" required value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="z. B. Embrace Reality and Deal with It" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="p-desc">Beschreibung</Label>
            <Textarea id="p-desc" required value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} className="min-h-28" />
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
              <Label htmlFor="p-source">Quelle</Label>
              <Input id="p-source" value={v.source} onChange={(e) => setV({ ...v, source: e.target.value })} />
            </div>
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
