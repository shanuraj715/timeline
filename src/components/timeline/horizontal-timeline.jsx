"use client";

import { useEffect, useMemo, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { differenceInCalendarDays } from "date-fns";
import { useDays } from "@/hooks/useDays";
import { useHorizontalScroll } from "@/hooks/useHorizontalScroll";
import { DayNode } from "@/components/timeline/day-node";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2 } from "lucide-react";
import styles from "@/components/timeline/horizontal-timeline.module.scss";

const NODE_WIDTH = 152;
const EDGE_THRESHOLD = 6;

// Horizontal spacing between nodes scales with how much time actually
// passed between them, so the timeline reads as a real timeline (time
// passing) rather than just N evenly-spaced events. Tune PIXELS_PER_DAY_GAP
// to taste; MAX_GAP_BONUS caps how much a single large gap (e.g. a
// multi-year jump) can stretch the layout.
const PIXELS_PER_DAY_GAP = 6;
const MAX_GAP_BONUS = 260;

function nodeWidthForGap(daysSincePrevious) {
  const gapDays = Math.max(daysSincePrevious - 1, 0);
  return NODE_WIDTH + Math.min(gapDays * PIXELS_PER_DAY_GAP, MAX_GAP_BONUS);
}

export function HorizontalTimeline({ slug, role, onOpenDay }) {
  // This scroll container must stay mounted across the loading/loaded
  // transition — refs aren't reactive, so a hook whose effect captures
  // ref.current on mount would silently attach to nothing if this div were
  // conditionally rendered only once data arrives.
  const scrollRef = useRef(null);
  useHorizontalScroll(scrollRef, { step: NODE_WIDTH * 3 });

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
    horizontal: true,
    count: days.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: (index) =>
      index === 0
        ? NODE_WIDTH
        : nodeWidthForGap(differenceInCalendarDays(new Date(days[index].date), new Date(days[index - 1].date))),
    overscan: 10,
  });

  const virtualItems = virtualizer.getVirtualItems();

  // Bidirectional infinite loading: fetch more once the rendered window gets
  // close to either edge of what's currently loaded.
  useEffect(() => {
    if (!virtualItems.length) return;
    const first = virtualItems[0].index;
    const last = virtualItems[virtualItems.length - 1].index;

    if (first < EDGE_THRESHOLD && hasPreviousPage && !isFetchingPreviousPage) {
      const el = scrollRef.current;
      const prevScrollWidth = el?.scrollWidth ?? 0;
      const prevScrollLeft = el?.scrollLeft ?? 0;
      fetchPreviousPage().then(() => {
        requestAnimationFrame(() => {
          if (!el) return;
          el.scrollLeft = prevScrollLeft + (el.scrollWidth - prevScrollWidth);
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

  // Land on the most recent (rightmost) memories on first load.
  const didInitialScroll = useRef(false);
  useEffect(() => {
    if (didInitialScroll.current || isLoading || !days.length || !scrollRef.current) return;
    scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    didInitialScroll.current = true;
  }, [days.length, isLoading]);

  return (
    <div
      ref={scrollRef}
      tabIndex={0}
      aria-label="Timeline, scroll horizontally to browse memories chronologically"
      className={styles.scrollContainer}
    >
      {isLoading && (
        <div className={styles.loadingRow}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className={styles.skeletonItem} />
          ))}
        </div>
      )}

      {!isLoading && days.length > 0 && (
        <div className={styles.track} style={{ width: virtualizer.getTotalSize() }}>
          {isFetchingPreviousPage && (
            <div className={styles.prevLoader}>
              <Loader2 size={16} className={styles.loaderIcon} />
            </div>
          )}
          {virtualItems.map((virtualItem) => (
            <DayNode
              key={virtualItem.key}
              slug={slug}
              role={role}
              day={days[virtualItem.index]}
              index={virtualItem.index}
              onOpen={onOpenDay}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                height: "100%",
                width: virtualItem.size,
                transform: `translateX(${virtualItem.start}px)`,
              }}
            />
          ))}
          {isFetchingNextPage && (
            <div className={styles.nextLoader} style={{ left: virtualizer.getTotalSize() + 16 }}>
              <Loader2 size={16} className={styles.loaderIcon} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
