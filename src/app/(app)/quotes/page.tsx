"use client";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import { toast } from "sonner";
import { MoreHorizontalIcon, PencilIcon, PlusIcon, QuoteIcon, Trash2Icon } from "lucide-react";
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
import { api } from "@/lib/client";
import type { QuoteT } from "@/lib/types";

export default function QuotesPage() {
  const params = useSearchParams();
  const { data, mutate } = useSWR<QuoteT[]>("/api/quotes");
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [filter, setFilter] = useState("all");
  const [favOnly, setFavOnly] = useState(false);
  const [editing, setEditing] = useState<QuoteT | null>(null);
  const [open, setOpen] = useState(false);

  const authors = useMemo(() => Array.from(new Set((data ?? []).map((q) => q.author).filter(Boolean) as string[])).sort(), [data]);
  const tags = useMemo(() => Array.from(new Set((data ?? []).flatMap((q) => q.tags))).sort(), [data]);

  const list = (data ?? []).filter((x) => {
    if (favOnly && !x.favorite) return false;
    if (filter !== "all") {
      if (filter.startsWith("#") ? !x.tags.includes(filter.slice(1)) : x.author !== filter) return false;
    }
    const q = query.trim().toLowerCase();
    return !q || [x.text, x.author ?? "", x.source ?? "", ...x.tags].some((s) => s.toLowerCase().includes(q));
  });

  const toggleFav = async (q: QuoteT) => {
    mutate(data?.map((x) => (x.id === q.id ? { ...x, favorite: !x.favorite } : x)), { revalidate: false });
    await api.patch(`/api/quotes/${q.id}`, { favorite: !q.favorite });
  };
  const remove = async (q: QuoteT) => {
    if (!confirm("Zitat löschen?")) return;
    await api.del(`/api/quotes/${q.id}`);
    mutate();
  };

  return (
    <>
      <PageHeader
        title="Zitate"
        description="Gedanken, die dich tragen."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <PlusIcon /> Zitat
          </Button>
        }
      />
      <LibraryToolbar
        query={query}
        onQuery={setQuery}
        filter={filter}
        onFilter={setFilter}
        filterOptions={[...authors, ...tags.map((t) => `#${t}`)]}
        filterLabel="Autoren & Tags"
        favOnly={favOnly}
        onFavOnly={setFavOnly}
        count={list.length}
      />
      {!data ? (
        <Skeleton className="h-64" />
      ) : list.length === 0 ? (
        <EmptyState icon={QuoteIcon} title="Keine Zitate gefunden" />
      ) : (
        <div className="columns-1 gap-4 md:columns-2 xl:columns-3 [&>*]:mb-4">
          {list.map((q) => (
            <Card key={q.id} className="break-inside-avoid gap-3">
              <div className="flex items-start gap-1 px-5">
                <QuoteIcon className="mt-1 size-4 shrink-0 text-primary/60" />
                <blockquote className="flex-1 pl-1 text-[15px] leading-relaxed">{q.text}</blockquote>
              </div>
              <div className="flex items-center gap-1 px-5">
                <div className="min-w-0 flex-1 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{q.author ?? "Unbekannt"}</span>
                  {q.source && <span> · {q.source}</span>}
                </div>
                <FavButton active={q.favorite} onClick={() => toggleFav(q)} />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label="Aktionen">
                      <MoreHorizontalIcon />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onSelect={() => {
                        setEditing(q);
                        setOpen(true);
                      }}
                    >
                      <PencilIcon /> Bearbeiten
                    </DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" onSelect={() => remove(q)}>
                      <Trash2Icon /> Löschen
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              {q.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 px-5">
                  {q.tags.map((t) => (
                    <button key={t} onClick={() => setFilter(`#${t}`)}>
                      <Badge variant="outline">#{t}</Badge>
                    </button>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
      <QuoteDialog open={open} onOpenChange={setOpen} editing={editing} onSaved={() => mutate()} />
    </>
  );
}

function QuoteDialog({ open, onOpenChange, editing, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; editing: QuoteT | null; onSaved: () => void }) {
  const blank = { text: "", author: "", source: "", tags: [] as string[], favorite: false };
  const [v, setV] = useState(blank);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const key = `${open}-${editing?.id ?? "new"}`;
  if (key !== lastKey) {
    setLastKey(key);
    if (open) setV(editing ? { text: editing.text, author: editing.author ?? "", source: editing.source ?? "", tags: editing.tags, favorite: editing.favorite } : blank);
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...v, author: v.author || null, source: v.source || null };
    if (editing) await api.patch(`/api/quotes/${editing.id}`, payload);
    else await api.post("/api/quotes", payload);
    toast.success("Gespeichert");
    onSaved();
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Zitat bearbeiten" : "Neues Zitat"}</DialogTitle>
          <DialogDescription>Zitat, Autor, Quelle und Tags.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="q-text">Zitat</Label>
            <Textarea id="q-text" required value={v.text} onChange={(e) => setV({ ...v, text: e.target.value })} className="min-h-24" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="q-author">Autor</Label>
              <Input id="q-author" value={v.author} onChange={(e) => setV({ ...v, author: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="q-source">Quelle</Label>
              <Input id="q-source" value={v.source} onChange={(e) => setV({ ...v, source: e.target.value })} />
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
