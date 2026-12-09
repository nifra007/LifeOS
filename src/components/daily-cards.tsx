"use client";
import useSWR from "swr";
import { CompassIcon, QuoteIcon, RefreshCwIcon, StarIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/client";
import type { DailySelection } from "@/lib/types";

export function useDaily(date: string) {
  const res = useSWR<DailySelection>(`/api/daily?date=${date}`);
  const reroll = async (what: "principle" | "quote") => {
    const next = await api.post<DailySelection>("/api/daily", { date, action: `reroll-${what}` });
    res.mutate({ ...next, showMorning: false }, { revalidate: false });
  };
  return { ...res, reroll };
}

export function PrincipleCard({ date }: { date: string }) {
  const { data, reroll } = useDaily(date);
  const p = data?.principle;
  return (
    <Card className="relative overflow-hidden">
      <div className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full bg-primary/10 blur-2xl" />
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          <CompassIcon className="size-3.5 text-primary" /> Today&apos;s Principle
        </CardTitle>
        <Button variant="ghost" size="icon-sm" className="-mt-2 -mr-2" onClick={() => reroll("principle")} aria-label="Anderes Prinzip">
          <RefreshCwIcon className="size-3.5" />
        </Button>
      </CardHeader>
      <CardContent>
        {p ? (
          <>
            <h3 className="flex items-start gap-1.5 text-[15px] leading-snug font-semibold">
              {p.title}
              {p.favorite && <StarIcon className="mt-0.5 size-3.5 shrink-0 fill-amber-400 text-amber-400" />}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.description}</p>
            <div className="mt-3 flex flex-wrap gap-1">
              <Badge variant="outline">{p.category}</Badge>
              {p.source && <Badge variant="outline">{p.source}</Badge>}
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Noch keine Prinzipien angelegt.</p>
        )}
      </CardContent>
    </Card>
  );
}

export function QuoteCard({ date }: { date: string }) {
  const { data, reroll } = useDaily(date);
  const q = data?.quote;
  return (
    <Card className="relative overflow-hidden">
      <div className="pointer-events-none absolute -bottom-12 -left-8 size-32 rounded-full bg-amber-400/10 blur-2xl" />
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          <QuoteIcon className="size-3.5 text-amber-500" /> Today&apos;s Quote
        </CardTitle>
        <Button variant="ghost" size="icon-sm" className="-mt-2 -mr-2" onClick={() => reroll("quote")} aria-label="Anderes Zitat">
          <RefreshCwIcon className="size-3.5" />
        </Button>
      </CardHeader>
      <CardContent>
        {q ? (
          <figure>
            <blockquote className="text-[15px] leading-relaxed font-medium">„{q.text}“</blockquote>
            <figcaption className="mt-3 text-xs text-muted-foreground">
              — {q.author ?? "Unbekannt"}
              {q.source && <span className="opacity-70"> · {q.source}</span>}
            </figcaption>
          </figure>
        ) : (
          <p className="text-sm text-muted-foreground">Noch keine Zitate angelegt.</p>
        )}
      </CardContent>
    </Card>
  );
}
