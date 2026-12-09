"use client";
import useSWR from "swr";
import { CompassIcon, QuoteIcon, SunriseIcon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToday } from "@/hooks/use-today";
import { api } from "@/lib/client";
import { fmtLong } from "@/lib/dates";
import type { DailySelection } from "@/lib/types";

/** "Good Morning"-Modal – erscheint einmal pro Kalendertag beim ersten Öffnen. */
export function MorningModal() {
  const today = useToday();
  const { data, mutate } = useSWR<DailySelection>(`/api/daily?date=${today}`);
  const open = !!data?.showMorning;

  const start = async () => {
    mutate({ ...data!, showMorning: false }, { revalidate: false });
    await api.post("/api/daily", { date: today, action: "seen" });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && start()}>
      <DialogContent hideClose className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <div className="relative bg-gradient-to-br from-amber-100 via-orange-50 to-violet-100 px-6 pt-8 pb-6 dark:from-amber-500/15 dark:via-orange-500/10 dark:to-violet-500/20">
          <SunriseIcon className="mb-3 size-8 text-amber-500" />
          <DialogTitle className="text-2xl font-semibold tracking-tight">Good Morning</DialogTitle>
          <DialogDescription className="mt-1 text-foreground/60">{fmtLong(today)}</DialogDescription>
        </div>
        <div className="flex flex-col gap-5 px-6 py-6">
          {data?.principle && (
            <section>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                <CompassIcon className="size-3.5" /> Principle of the Day
              </div>
              <h3 className="font-semibold">{data.principle.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{data.principle.description}</p>
            </section>
          )}
          {data?.quote && (
            <section className="border-l-2 border-primary/40 pl-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                <QuoteIcon className="size-3.5" /> Quote of the Day
              </div>
              <blockquote className="text-[15px] leading-relaxed italic">„{data.quote.text}“</blockquote>
              {data.quote.author && <p className="mt-1.5 text-xs text-muted-foreground">— {data.quote.author}</p>}
            </section>
          )}
          {!data?.principle && !data?.quote && (
            <p className="text-sm text-muted-foreground">Lege Prinzipien und Zitate an, um hier jeden Morgen Inspiration zu erhalten.</p>
          )}
          <Button size="lg" className="w-full" onClick={start}>
            Start My Day
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
