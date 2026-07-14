"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Video from "yet-another-react-lightbox/plugins/video";
import Thumbnails from "yet-another-react-lightbox/plugins/thumbnails";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";
import { ChevronLeft, ChevronRight, Info, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { useDayMedia } from "@/hooks/useDayMedia";
import { MetadataPanel } from "@/components/viewer/metadata-panel";
import { resolveActiveTheme } from "@/lib/theme/resolveActiveTheme";
import styles from "@/components/viewer/media-viewer.module.scss";
import "@/components/viewer/media-viewer.global.scss";

// The thumbnails plugin sizes its strip to fit its content and lets the
// library's own JS center the active thumbnail within the available width
// — with a fixed thumbnail size, a day with only a few photos ends up as a
// small cluster centered in a mostly-empty strip instead of filling it.
// Computing the size from the current day's item count instead makes the
// strip actually span the available width either way: fewer photos means
// bigger thumbnails (up to a sane cap), more photos means smaller ones
// (down to a legible floor, past which it's a scrollable filmstrip again).
const THUMB_GAP = 4;
const THUMB_MIN = 36;
const THUMB_MAX = 200;
const THUMB_CHROME = 24; // .yarl__thumbnails_container's own margin + padding, see media-viewer.global.scss

function toSlide(item) {
  if (item.type === "video") {
    return {
      type: "video",
      width: item.width || 1920,
      height: item.height || 1080,
      poster: item.thumbnailUrl || undefined,
      sources: [{ src: item.fileUrl, type: item.mimeType }],
      media: item,
    };
  }
  return {
    src: item.previewUrl || item.fileUrl,
    width: item.width || 1600,
    height: item.height || 1200,
    media: item,
  };
}

export function MediaViewer({ slug, days, initialDayKey, initialMediaId, role, themeState, onClose }) {
  const [dayKey, setDayKey] = useState(initialDayKey);
  const [index, setIndex] = useState(0);
  const [pendingEdge, setPendingEdge] = useState(null); // "prev" | "next" | null
  const [pendingMediaId, setPendingMediaId] = useState(initialMediaId || null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [thumbSize, setThumbSize] = useState(THUMB_MAX);

  const { data: media, isLoading } = useDayMedia(slug, dayKey);

  useEffect(() => {
    if (!media || media.length === 0) return;

    function recompute() {
      const available = window.innerWidth - THUMB_CHROME;
      const raw = (available - (media.length - 1) * THUMB_GAP) / media.length;
      // Rounds up, not down: erring toward the strip's content being very
      // slightly wider than the available space (safely clipped by the
      // container's own overflow:hidden) reliably kills the trailing gap
      // that rounding down leaves for the library's own centering logic to
      // split evenly across both ends instead.
      setThumbSize(Math.ceil(Math.min(THUMB_MAX, Math.max(THUMB_MIN, raw))));
    }

    recompute();
    window.addEventListener("resize", recompute);
    return () => window.removeEventListener("resize", recompute);
  }, [media]);

  const dayIndex = useMemo(() => days.findIndex((d) => d.dayKey === dayKey), [days, dayKey]);
  const prevDay = dayIndex > 0 ? days[dayIndex - 1] : null;
  const nextDay = dayIndex >= 0 && dayIndex < days.length - 1 ? days[dayIndex + 1] : null;
  const currentDay = dayIndex >= 0 ? days[dayIndex] : null;

  // Resolved off the day actually being viewed, not today's date — browsing
  // back to a past birthday shows that day's theme even if today isn't June 1st.
  const dayTheme = useMemo(
    () => (currentDay ? resolveActiveTheme(themeState?.baseTheme, themeState?.overrides, currentDay.date) : null),
    [currentDay, themeState]
  );

  // Opening straight to a specific search result: once that day's media has
  // loaded, land on that exact item instead of the start of the stack.
  useEffect(() => {
    if (!pendingMediaId || !media) return;
    const targetIndex = media.findIndex((m) => m.id === pendingMediaId);
    if (targetIndex >= 0) setIndex(targetIndex);
    setPendingMediaId(null);
  }, [pendingMediaId, media]);

  // Once a day switch triggered by hitting an edge finishes loading, land on
  // the correct end of the new day's stack instead of always index 0.
  useEffect(() => {
    if (!pendingEdge || !media) return;
    setIndex(pendingEdge === "next" ? 0 : Math.max(media.length - 1, 0));
    setPendingEdge(null);
  }, [pendingEdge, media]);

  // Deleting the last item in a day (or the whole day emptying out from
  // under the viewer) should close the lightbox instead of showing nothing.
  useEffect(() => {
    if (!isLoading && media && media.length === 0) {
      onClose();
      return;
    }
    if (media && index > media.length - 1) {
      setIndex(Math.max(media.length - 1, 0));
    }
  }, [media, isLoading, index, onClose]);

  const goToDay = useCallback(
    (direction) => {
      const target = direction === "next" ? nextDay : prevDay;
      if (!target) return;
      setPendingEdge(direction);
      setDayKey(target.dayKey);
    },
    [nextDay, prevDay]
  );

  const slides = useMemo(() => (media || []).map(toSlide), [media]);
  const current = media?.[index];

  // The library owns arrow-key handling internally and simply no-ops at a
  // finite carousel's edge, so cross-day navigation needs its own listener —
  // capture phase, so it runs before the library's handler on the same keys.
  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "ArrowRight" && index === slides.length - 1 && nextDay) {
        e.preventDefault();
        e.stopPropagation();
        goToDay("next");
      } else if (e.key === "ArrowLeft" && index === 0 && prevDay) {
        e.preventDefault();
        e.stopPropagation();
        goToDay("prev");
      }
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [index, slides.length, nextDay, prevDay, goToDay]);

  if (isLoading || !media) {
    return (
      <div className={styles.loadingOverlay}>
        <Loader2 className={styles.spinnerIcon} />
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <Lightbox
        open
        close={onClose}
        index={index}
        slides={slides}
        on={{
          view: ({ index: i }) => setIndex(i),
          click: () => {},
        }}
        carousel={{ finite: true }}
        plugins={[Zoom, Video, Thumbnails]}
        zoom={{ maxZoomPixelRatio: 4, scrollToZoom: true }}
        thumbnails={{
          position: "bottom",
          border: 0,
          padding: 3,
          gap: THUMB_GAP,
          width: thumbSize,
          height: thumbSize,
        }}
        styles={{ container: { backgroundColor: "rgba(0,0,0,0.92)" } }}
        toolbar={{
          buttons: [
            <button
              key="info"
              type="button"
              className="yarl__button"
              aria-label="Toggle info"
              onClick={() => setPanelOpen((v) => !v)}
            >
              <Info size={20} />
            </button>,
            "close",
          ],
        }}
        render={{
          buttonPrev: index === 0 && prevDay
            ? () => <EdgeNavButton direction="prev" date={prevDay.date} onClick={() => goToDay("prev")} />
            : undefined,
          buttonNext: index === slides.length - 1 && nextDay
            ? () => <EdgeNavButton direction="next" date={nextDay.date} onClick={() => goToDay("next")} />
            : undefined,
        }}
      />

      {dayTheme &&
        createPortal(
          <div className={styles.themeChip}>
            <span className={styles.themeChipSwatch} style={{ background: dayTheme.colors.primary }} />
            {dayTheme.name}
          </div>,
          document.body
        )}

      {panelOpen &&
        current &&
        createPortal(
          // The lightbox library portals itself to document.body at
          // z-index 9999 (see .yarl__portal in its stylesheet). This panel
          // was previously a non-portaled child of the z-50 wrapper above,
          // which traps any z-index it sets inside that wrapper's own
          // stacking context — no z-index value there can ever out-stack a
          // sibling of the wrapper itself. Portaling here too makes it a
          // sibling of .yarl__portal at the body level, where its z-index
          // actually gets compared against the lightbox's.
          <MetadataPanel
            media={current}
            role={role}
            onClose={() => setPanelOpen(false)}
            onDeleted={() => setPanelOpen(false)}
          />,
          document.body
        )}
    </div>
  );
}

function EdgeNavButton({ direction, date, onClick }) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`yarl__button ${styles.edgeNavButton}`}
      title={`Go to ${format(new Date(date), "MMM d, yyyy")}`}
    >
      {direction === "prev" && <Icon size={16} />}
      <span className={styles.edgeNavDate}>{format(new Date(date), "MMM d, yyyy")}</span>
      {direction === "next" && <Icon size={16} />}
    </button>
  );
}
