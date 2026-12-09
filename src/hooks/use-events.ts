"use client";
import { useMemo } from "react";
import useSWR from "swr";
import { expandEvents } from "@/lib/recurrence";
import type { CalendarEvent } from "@/lib/types";

/** Lädt Termine für einen Zeitraum und expandiert Wiederholungen lokal. */
export function useEvents(start: Date | null, end: Date | null) {
  const key = start && end ? `/api/events?start=${start.toISOString()}&end=${end.toISOString()}` : null;
  const res = useSWR<CalendarEvent[]>(key);
  const startMs = start?.getTime();
  const endMs = end?.getTime();
  const data = res.data;
  const occurrences = useMemo(
    () => (data && startMs != null && endMs != null ? expandEvents(data, new Date(startMs), new Date(endMs)) : []),
    [data, startMs, endMs],
  );
  return { ...res, occurrences };
}
