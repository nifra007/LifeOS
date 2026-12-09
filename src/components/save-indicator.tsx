import { CheckIcon, CloudIcon, LoaderIcon, TriangleAlertIcon } from "lucide-react";
import type { SaveState } from "@/hooks/use-autosave";

export function SaveIndicator({ state }: { state: SaveState }) {
  const map = {
    idle: { icon: CloudIcon, text: "Autosave aktiv", cls: "text-muted-foreground" },
    pending: { icon: CloudIcon, text: "Änderungen…", cls: "text-muted-foreground" },
    saving: { icon: LoaderIcon, text: "Speichert…", cls: "text-muted-foreground [&_svg]:animate-spin" },
    saved: { icon: CheckIcon, text: "Gespeichert", cls: "text-emerald-600 dark:text-emerald-400" },
    error: { icon: TriangleAlertIcon, text: "Fehler beim Speichern", cls: "text-destructive" },
  }[state];
  return (
    <span className={`flex items-center gap-1.5 text-xs ${map.cls}`}>
      <map.icon className="size-3.5" /> {map.text}
    </span>
  );
}
