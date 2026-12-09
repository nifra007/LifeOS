"use client";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { isDayKey } from "@/lib/dates";

const CalendarView = dynamic(() => import("@/components/calendar/calendar-view"), {
  ssr: false,
  loading: () => <Skeleton className="h-[640px]" />,
});

export default function CalendarPage() {
  const params = useSearchParams();
  const date = params.get("date");
  return (
    <>
      <PageHeader title="Kalender" description="Termine mit Wiederholungen – täglich, wöchentlich, monatlich, jährlich." />
      <CalendarView initialDate={isDayKey(date) ? date : undefined} />
    </>
  );
}
