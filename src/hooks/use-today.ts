"use client";
import { useEffect, useState } from "react";
import { localKey } from "@/lib/dates";

/** Aktueller Tag (lokale Zeitzone) – aktualisiert sich um Mitternacht automatisch. */
export function useToday() {
  const [today, setToday] = useState(() => localKey(new Date()));
  useEffect(() => {
    const id = setInterval(() => {
      const k = localKey(new Date());
      setToday((prev) => (prev === k ? prev : k));
    }, 30_000);
    const onFocus = () => setToday(localKey(new Date()));
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, []);
  return today;
}
