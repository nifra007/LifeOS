"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import {
  CalendarIcon,
  CircleCheckIcon,
  CompassIcon,
  LibraryIcon,
  LoaderIcon,
  MoonStarIcon,
  QuoteIcon,
  RepeatIcon,
  TargetIcon,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { NAV_SECTIONS, SETTINGS_ITEM } from "@/components/nav";
import type { SearchHit } from "@/lib/services/search";

const GROUPS: Record<SearchHit["type"], { label: string; icon: React.ElementType }> = {
  task: { label: "Aufgaben", icon: CircleCheckIcon },
  recurring: { label: "Wiederholungen", icon: RepeatIcon },
  review: { label: "Reviews", icon: MoonStarIcon },
  goal: { label: "Ziele", icon: TargetIcon },
  principle: { label: "Prinzipien", icon: CompassIcon },
  quote: { label: "Zitate", icon: QuoteIcon },
  information: { label: "Informationen", icon: LibraryIcon },
  event: { label: "Kalender", icon: CalendarIcon },
};

export function CommandSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 200);
    return () => clearTimeout(t);
  }, [q]);

  const { data, isLoading } = useSWR<SearchHit[]>(
    open && debounced.length >= 2 ? `/api/search?q=${encodeURIComponent(debounced)}` : null,
  );

  const go = (href: string) => {
    onOpenChange(false);
    setQ("");
    router.push(href);
  };

  const pages = [...NAV_SECTIONS.flatMap((s) => s.items), SETTINGS_ITEM];
  const grouped = (data ?? []).reduce<Record<string, SearchHit[]>>((acc, h) => {
    (acc[h.type] ??= []).push(h);
    return acc;
  }, {});

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent hideClose className="top-[15%] translate-y-0 overflow-hidden p-0 sm:max-w-xl" aria-describedby={undefined}>
        <DialogTitle className="sr-only">Globale Suche</DialogTitle>
        <Command shouldFilter={false}>
          <CommandInput
            value={q}
            onValueChange={setQ}
            placeholder="Aufgaben, Reviews, Ziele, Prinzipien, Zitate, Termine…"
          />
          <CommandList>
            {debounced.length >= 2 && isLoading && (
              <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                <LoaderIcon className="size-4 animate-spin" /> Suche…
              </div>
            )}
            {debounced.length >= 2 && !isLoading && data?.length === 0 && <CommandEmpty>Keine Treffer für „{debounced}“.</CommandEmpty>}
            {debounced.length < 2 && (
              <CommandGroup heading="Navigation">
                {pages
                  .filter((p) => p.label.toLowerCase().includes(q.toLowerCase()))
                  .map((p) => (
                    <CommandItem key={p.href} value={p.href} onSelect={() => go(p.href)}>
                      <p.icon />
                      {p.label}
                      {p.shortcut && <span className="ml-auto font-mono text-[10px] text-muted-foreground">{p.shortcut}</span>}
                    </CommandItem>
                  ))}
              </CommandGroup>
            )}
            {Object.entries(grouped).map(([type, hits]) => {
              const g = GROUPS[type as SearchHit["type"]];
              return (
                <CommandGroup key={type} heading={g.label}>
                  {hits.map((h) => (
                    <CommandItem key={`${h.type}-${h.id}`} value={`${h.type}-${h.id}`} onSelect={() => go(h.href)}>
                      <g.icon />
                      <div className="min-w-0 flex-1">
                        <div className="truncate">{h.title}</div>
                        {h.subtitle && <div className="truncate text-xs text-muted-foreground">{h.subtitle}</div>}
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              );
            })}
          </CommandList>
          <div className="flex items-center gap-3 border-t px-4 py-2 text-[11px] text-muted-foreground">
            <span>↑↓ navigieren</span>
            <span>↵ öffnen</span>
            <span>esc schließen</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
