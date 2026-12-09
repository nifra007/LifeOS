import * as React from "react";
import { cn } from "@/lib/utils";

/** Schlanker Fortschrittsbalken (rein CSS, server-tauglich). */
function Progress({
  value,
  className,
  indicatorClassName,
  style,
}: {
  value: number;
  className?: string;
  indicatorClassName?: string;
  style?: React.CSSProperties;
}) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v}
      className={cn("relative h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className={cn("h-full rounded-full bg-primary transition-[width] duration-500 ease-out", indicatorClassName)}
        style={{ width: `${v}%`, ...style }}
      />
    </div>
  );
}

export { Progress };
