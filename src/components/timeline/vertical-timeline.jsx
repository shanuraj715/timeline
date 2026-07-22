"use client";

import { useEffect, useMemo, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { differenceInCalendarDays, format } from "date-fns";
import { useDays } from "@/hooks/useDays";
import { StackedCard } from "@/components/timeline/stacked-card";
import { DayCaption } from "@/components/timeline/day-caption";
import { permissions } from "@/lib/rbac/permissions";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2 } from "lucide-react";
import styles from "@/components/timeline/vertical-timeline.module.scss";

const ROW_HEIGHT = 128;
const EDGE_THRESHOLD = 6;

// Mirrors horizontal-timeline.jsx's PIXELS_PER_DAY_GAP/MAX_GAP_BONUS idea,
// just spent on row height instead of column width — a big jump in time
// still reads as a visible gap in the rail, not just a same-size row.
const PIXELS_PER_DAY_GAP = 4;
const MAX_GAP_BONUS = 160;

function rowHeightForGap(daysSincePrevious) {
  const gapDays = Math.max(daysSincePrevious - 1, 0);
  return ROW_HEIGHT + Math.min(gapDays * PIXELS_PER_DAY_GAP, MAX_GAP_BONUS);
}

export function VerticalTimeline({ slug, role, onOpenDay }) {
  const scrollRef = useRef(null);
  const canEditCaption = permissions.editMediaMetadata(role);

  const {
    data,
    isLoading,
    fetchNextPage,
    fetchPreviousPage,
    hasNextPage,
    hasPreviousPage,
    isFetchingNextPage,
    isFetchingPreviousPage,
  } = useDays(slug);

  const days = useMemo(() => data?.pages.flatMap((p) => p.days) ?? [], [data]);

  const virtualizer = useVirtualizer({
    count: days.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: (index) =>
      index === 0
        ? ROW_HEIGHT
        : rowHeightForGap(differenceInCalendarDays(new Date(days[index].date), new Date(days[index - 1].date))),
    overscan: 8,
  });

  const virtualItems = virtualizer.getVirtualItems();

  useEffect(() => {
    if (!virtualItems.length) return;
    const first = virtualItems[0].index;
    const last = virtualItems[virtualItems.length - 1].index;

    if (first < EDGE_THRESHOLD && hasPreviousPage && !isFetchingPreviousPage) {
      const el = scrollRef.current;
      const prevScrollHeight = el?.scrollHeight ?? 0;
      const prevScrollTop = el?.scrollTop ?? 0;
      fetchPreviousPage().then(() => {
        requestAnimationFrame(() => {
          if (!el) return;
          el.scrollTop = prevScrollTop + (el.scrollHeight - prevScrollHeight);
        });
      });
    }
    if (last > days.length - EDGE_THRESHOLD && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [
    virtualItems,
    days.length,
    hasPreviousPage,
    hasNextPage,
    isFetchingPreviousPage,
    isFetchingNextPage,
    fetchPreviousPage,
    fetchNextPage,
  ]);

  // Land on the most recent (bottommost) memories on first load.
  const didInitialScroll = useRef(false);
  useEffect(() => {
    if (didInitialScroll.current || isLoading || !days.length || !scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    didInitialScroll.current = true;
  }, [days.length, isLoading]);

  return (
    <div ref={scrollRef} tabIndex={0} aria-label="Timeline, scroll to browse memories chronologically" className={styles.scrollContainer}>
      {isLoading && (
        <div className={styles.loadingColumn}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className={styles.skeletonItem} />
          ))}
        </div>
      )}

      {!isLoading && days.length > 0 && (
        <div className={styles.track} style={{ height: virtualizer.getTotalSize() }}>
          {isFetchingPreviousPage && (
            <div className={styles.prevLoader}>
              <Loader2 size={16} className={styles.loaderIcon} />
            </div>
          )}
          {virtualItems.map((virtualItem) => {
            const day = days[virtualItem.index];
            return (
              <div
                key={virtualItem.key}
                className={styles.row}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: virtualItem.size,
                  transform: `translateY(${virtualItem.start}px)`,
                }}
              >
                <div aria-hidden className={styles.rail} />
                <div className={styles.dot} />
                <div className={styles.content}>
                  <StackedCard
                    cover={day.cover}
                    count={day.mediaCount}
                    favorite={day.favoriteCount > 0}
                    onClick={() => onOpenDay(day.dayKey)}
                  />
                  <div className={styles.labelStack}>
                    <span className={styles.dateLabel}>{format(new Date(day.date), "MMM d, yyyy")}</span>
                    <DayCaption slug={slug} day={day} canEdit={canEditCaption} />
                  </div>
                </div>
              </div>
            );
          })}
          {isFetchingNextPage && (
            <div className={styles.nextLoader} style={{ top: virtualizer.getTotalSize() + 16 }}>
              <Loader2 size={16} className={styles.loaderIcon} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
