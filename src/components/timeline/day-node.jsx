"use client";

import { format } from "date-fns";
import { StackedCard } from "@/components/timeline/stacked-card";
import { cn } from "@/lib/utils";

const STEM_HEIGHT = 22;

/**
 * Alternates each day above/below a continuous horizontal rail, connected
 * by a short stem — a "branch" per day rather than every card sitting
 * directly on the rail. `index` (this node's position in the overall
 * chronological sequence, not just within the virtualized window) drives
 * the alternation so it stays stable as the user scrolls in either
 * direction and pages load in.
 */
export function DayNode({ day, index, onOpen, style }) {
  const date = new Date(day.date);
  const isAbove = index % 2 === 0;

  const dateLabel = (
    <span className="my-1.5 whitespace-nowrap text-[11px] font-medium text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
      {format(date, "MMM d, yyyy")}
    </span>
  );
  const stem = (
    <div aria-hidden className="w-px bg-black/15 dark:bg-white/20" style={{ height: STEM_HEIGHT }} />
  );
  const card = (
    <StackedCard
      cover={day.cover}
      count={day.mediaCount}
      favorite={day.favoriteCount > 0}
      onClick={() => onOpen(day.dayKey)}
    />
  );

  return (
    <div style={style} className="relative">
      {/* Each node draws its own segment of the rail, full-width, so adjacent
          segments connect into one continuous line without any global offset math. */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-black/10 dark:bg-white/15"
      />
      <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--color-accent) ring-4 ring-(--color-canvas) dark:ring-(--color-canvas-dark)" />

      <div
        className={cn(
          "absolute left-1/2 flex -translate-x-1/2 flex-col items-center",
          isAbove ? "bottom-1/2" : "top-1/2"
        )}
      >
        {isAbove ? (
          <>
            {card}
            {dateLabel}
            {stem}
          </>
        ) : (
          <>
            {stem}
            {dateLabel}
            {card}
          </>
        )}
      </div>
    </div>
  );
}
