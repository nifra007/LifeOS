"use client";
import { useState } from "react";
import { PlusIcon, SlidersHorizontalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Schnell-Eingabe: Titel + Enter. Kürzel: "!1".."!4" setzt die Priorität, "#kategorie" die Kategorie. */
export function QuickAdd({
  onAdd,
  onOpenDetails,
}: {
  onAdd: (title: string, extra: { priority?: "URGENT" | "HIGH" | "MEDIUM" | "LOW"; category?: string }) => void;
  onOpenDetails: () => void;
}) {
  const [value, setValue] = useState("");
  const submit = () => {
    let title = value.trim();
    if (!title) return;
    const extra: { priority?: "URGENT" | "HIGH" | "MEDIUM" | "LOW"; category?: string } = {};
    const p = title.match(/(?:^|\s)!([1-4])(?=\s|$)/);
    if (p) {
      extra.priority = (["URGENT", "HIGH", "MEDIUM", "LOW"] as const)[Number(p[1]) - 1];
      title = title.replace(p[0], " ");
    }
    const c = title.match(/(?:^|\s)#([\p{L}\d-]+)/u);
    if (c) {
      extra.category = c[1].charAt(0).toUpperCase() + c[1].slice(1);
      title = title.replace(c[0], " ");
    }
    onAdd(title.replace(/\s+/g, " ").trim(), extra);
    setValue("");
  };
  return (
    <div className="flex items-center gap-2 rounded-lg border bg-card px-2.5 shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/20">
      <PlusIcon className="size-4 text-muted-foreground" />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="Aufgabe hinzufügen …"
        title="Kürzel: !1–!4 = Priorität, #Kategorie"
        className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
      <Button variant="ghost" size="icon-sm" onClick={onOpenDetails} aria-label="Mit Details anlegen">
        <SlidersHorizontalIcon />
      </Button>
    </div>
  );
}
