"use client";

import { format } from "date-fns";
import { StackedCard } from "@/components/timeline/stacked-card";
import { DayCaption } from "@/components/timeline/day-caption";
import { permissions } from "@/lib/rbac/permissions";
import { cn } from "@/lib/utils";
import styles from "@/components/timeline/day-node.module.scss";

const STEM_HEIGHT = 22;

/**
 * Alternates each day above/below a continuous horizontal rail, connected
 * by a short stem — a "branch" per day rather than every card sitting
 * directly on the rail. `index` (this node's position in the overall
 * chronological sequence, not just within the virtualized window) drives
 * the alternation so it stays stable as the user scrolls in either
 * direction and pages load in.
 */
export function DayNode({ slug, role, day, index, onOpen, style }) {
  const date = new Date(day.date);
  const isAbove = index % 2 === 0;
  const canEditCaption = permissions.editMediaMetadata(role);

  const dateLabel = (
    <div className={styles.labelStack}>
      <span className={styles.dateLabel}>
        {format(date, "MMM d, yyyy")}
      </span>
      <DayCaption slug={slug} day={day} canEdit={canEditCaption} />
    </div>
  );
  const stem = <div aria-hidden className={styles.stem} style={{ height: STEM_HEIGHT }} />;
  const card = (
    <StackedCard
      cover={day.cover}
      count={day.mediaCount}
      favorite={day.favoriteCount > 0}
      onClick={() => onOpen(day.dayKey)}
    />
  );

  return (
    <div style={style} className={styles.wrapper}>
      {/* Each node draws its own segment of the rail, full-width, so adjacent
          segments connect into one continuous line without any global offset math. */}
      <div aria-hidden className={styles.rail} />
      <div className={styles.dot} />

      <div className={cn(styles.marker, isAbove ? styles.markerAbove : styles.markerBelow)}>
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
