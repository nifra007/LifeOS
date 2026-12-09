"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export type SaveState = "idle" | "pending" | "saving" | "saved" | "error";

/**
 * Sammelt Teil-Updates und speichert sie gebündelt nach `delay` ms.
 * Beim Verlassen der Seite/Wechsel des Schlüssels wird sofort gespeichert.
 */
export function useAutosave<T extends object>(save: (patch: Partial<T>) => Promise<unknown>, key: string, delay = 700) {
  const [state, setState] = useState<SaveState>("idle");
  const pending = useRef<Partial<T>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const patch = pending.current;
    if (Object.keys(patch).length === 0) return;
    pending.current = {};
    setState("saving");
    try {
      await saveRef.current(patch);
      setState("saved");
    } catch {
      pending.current = { ...patch, ...pending.current };
      setState("error");
    }
  }, []);

  const queue = useCallback(
    (patch: Partial<T>) => {
      pending.current = { ...pending.current, ...patch };
      setState("pending");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, delay);
    },
    [flush, delay],
  );

  useEffect(() => {
    const onHide = () => void flush();
    window.addEventListener("beforeunload", onHide);
    return () => {
      window.removeEventListener("beforeunload", onHide);
      void flush();
    };
  }, [flush, key]);

  return { queue, flush, state };
}
