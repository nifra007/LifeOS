"use client";
import { SearchIcon, StarIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function LibraryToolbar({
  query,
  onQuery,
  filter,
  onFilter,
  filterOptions,
  filterLabel,
  favOnly,
  onFavOnly,
  count,
}: {
  query: string;
  onQuery: (v: string) => void;
  filter: string;
  onFilter: (v: string) => void;
  filterOptions: string[];
  filterLabel: string;
  favOnly: boolean;
  onFavOnly: (v: boolean) => void;
  count: number;
}) {
  return (
    <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <SearchIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Suchen…" className="pl-9" />
      </div>
      <Select value={filter} onValueChange={onFilter}>
        <SelectTrigger className="sm:w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Alle {filterLabel}</SelectItem>
          {filterOptions.map((o) => (
            <SelectItem key={o} value={o}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <button
        onClick={() => onFavOnly(!favOnly)}
        className={cn(
          "flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm shadow-xs transition-colors",
          favOnly ? "border-amber-400/50 bg-amber-400/10 text-amber-700 dark:text-amber-300" : "bg-card text-muted-foreground hover:text-foreground",
        )}
      >
        <StarIcon className={cn("size-4", favOnly && "fill-amber-400 text-amber-400")} /> Favoriten
      </button>
      <span className="text-xs text-muted-foreground tabular-nums sm:ml-1">{count} Einträge</span>
    </div>
  );
}

export function FavButton({ active, onClick }: { active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className="rounded-md p-1 transition-colors hover:bg-accent" aria-label={active ? "Favorit entfernen" : "Als Favorit markieren"}>
      <StarIcon className={cn("size-4", active ? "fill-amber-400 text-amber-400" : "text-muted-foreground")} />
    </button>
  );
}
