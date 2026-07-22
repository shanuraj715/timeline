"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Video from "yet-another-react-lightbox/plugins/video";
import Thumbnails from "yet-another-react-lightbox/plugins/thumbnails";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";
import { ChevronLeft, ChevronRight, Info, Loader2, Pause, Play, Volume2, VolumeX, Maximize } from "lucide-react";
import { format } from "date-fns";
import { useDayMedia } from "@/hooks/useDayMedia";
import { MetadataPanel } from "@/components/viewer/metadata-panel";
import { MediaCaptionBar } from "@/components/viewer/media-caption-bar";
import { permissions } from "@/lib/rbac/permissions";
import { resolveActiveTheme } from "@/lib/theme/resolveActiveTheme";
import styles from "@/components/viewer/media-viewer.module.scss";
import "@/components/viewer/media-viewer.global.scss";

// The thumbnails plugin only supports ONE uniform box size for every
// thumbnail (its `width`/`height` options set CSS custom properties on the
// shared track, inherited by every `.yarl__thumbnails_thumbnail` alike —
// confirmed by reading the plugin's own source, there's no per-slide size
// option anywhere in its public API). That's what caused portrait photos
// and landscape photos to render in the exact same box shape, each
// letterboxed (the library's default thumbnail imageFit is "contain") to
// fit whichever orientation the uniform box happened to be.
//
// AspectThumbnail below works around that: `render.thumbnail` DOES hand
// back the actual `slide` being rendered, so a small custom component can
// reach up to its own parent `.yarl__thumbnails_thumbnail` button (the one
// DOM node the library itself doesn't let us size per-slide) and set that
// specific button's width from that specific photo's own aspect ratio.
// Height stays the fixed THUMB_HEIGHT for every thumbnail — this is
// intentionally NOT itself computed from aspect ratio, so the strip's
// overall height still never changes as you browse between days.
const THUMB_GAP = 4;
const THUMB_MIN = 36; // clamp floor — an extreme portrait shouldn't shrink to an illegible sliver
const THUMB_MAX = 200; // clamp ceiling — an extreme panorama shouldn't blow out the strip's width
const THUMB_HEIGHT = 90; // fixed for every thumbnail — the strip itself never changes height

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

function AspectThumbnail({ slide }) {
  const ref = useRef(null);

  useEffect(() => {
    const button = ref.current?.closest(".yarl__thumbnails_thumbnail");
    if (!button) return;
    const ratio = (slide.width || 1) / (slide.height || 1);
    const width = Math.round(Math.min(THUMB_MAX, Math.max(THUMB_MIN, THUMB_HEIGHT * ratio)));
    button.style.width = `${width}px`;
    // The library sizes the button via `flex: 0 0 auto` off its CSS width
    // custom property; setting an explicit inline flex-basis here too
    // keeps the flex layout from ever falling back to the shared/uniform
    // width for this one button.
    button.style.flex = `0 0 ${width}px`;
  }, [slide.width, slide.height]);

  const src = slide.media?.thumbnailUrl || slide.poster || slide.src;

  return <img ref={ref} src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />;
}

export function MediaViewer({ slug, days, initialDayKey, initialMediaId, role, themeState, onClose }) {
  const [dayKey, setDayKey] = useState(initialDayKey);
  const [index, setIndex] = useState(0);
  const [pendingEdge, setPendingEdge] = useState(null); // "prev" | "next" | null
  const [pendingMediaId, setPendingMediaId] = useState(initialMediaId || null);
  const [panelOpen, setPanelOpen] = useState(false);

  const { data: media, isLoading } = useDayMedia(slug, dayKey);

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
        // Native controls replaced by <VideoControls> below, styled to
        // match the rest of the viewer instead of each browser's own
        // (wildly inconsistent) default video UI.
        video={{ controls: false, playsInline: true }}
        thumbnails={{
          position: "bottom",
          border: 0,
          padding: 3,
          gap: THUMB_GAP,
          // Square default — AspectThumbnail overrides each button's own
          // width from that specific photo's aspect ratio right after
          // mount, so this is only what briefly shows before that runs.
          width: THUMB_HEIGHT,
          height: THUMB_HEIGHT,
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
          thumbnail: ({ slide }) => <AspectThumbnail slide={slide} />,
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

      <VideoControls current={current} />

      {current && (
        <MediaCaptionBar
          media={current}
          canEdit={permissions.editMediaMetadata(role)}
          hasVideoControls={current.type === "video"}
        />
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

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

// Replaces the browser's native <video controls> (see video={{controls:
// false}} on <Lightbox> above) with a bar styled to match the rest of the
// viewer. The Video plugin renders its own <video> element internally with
// no ref/callback exposed for it — this locates that actual DOM node by
// matching its resolved currentSrc against the active item's fileUrl, then
// drives it directly (play/pause, seek, mute, fullscreen) via the standard
// HTMLMediaElement API, the same way AspectThumbnail reaches into the
// thumbnail plugin's own DOM for per-slide sizing it otherwise has no hook
// for.
//
// Deliberately NOT tied to the video's own rendered position/size (an
// earlier version measured it directly) — this is a detached bar docked to
// the bottom of the whole viewer at a fixed full width, the same way a
// native player's control bar sits below the video rather than floating
// over it. That also sidesteps the video's own aspect ratio/orientation
// entirely; the bar's layout no longer has any dependency on it.
function VideoControls({ current }) {
  const videoRef = useRef(null);
  const [ready, setReady] = useState(false);
  // Portaling here instead of document.body so the controls stay visible
  // when the viewer goes fullscreen (see toggleFullscreen) — only the
  // fullscreen element and its own descendants stay on screen in
  // fullscreen; a document.body-level sibling of it would simply vanish.
  // .yarl__portal already covers the full viewport in the normal (non-
  // fullscreen) case too, so this is a no-op visually until fullscreen is
  // actually toggled.
  const [portalTarget, setPortalTarget] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [scrubbing, setScrubbing] = useState(false);

  const isVideo = current?.type === "video";

  useEffect(() => {
    videoRef.current = null;
    setReady(false);
    setPortalTarget(null);
    if (!isVideo || !current?.fileUrl) return;

    let cancelled = false;
    const target = new URL(current.fileUrl, window.location.href).href;

    function findVideo() {
      if (cancelled) return;
      const videos = document.querySelectorAll(".yarl__video_container video");
      const match = Array.from(videos).find((v) => v.currentSrc === target);
      if (match) {
        videoRef.current = match;
        setPlaying(!match.paused);
        setMuted(match.muted);
        setVolume(match.volume);
        setDuration(match.duration || 0);
        setCurrentTime(match.currentTime || 0);
        setPortalTarget(match.closest(".yarl__portal"));
        setReady(true);
      } else {
        requestAnimationFrame(findVideo); // the library mounts <video> asynchronously, after its container's rect resolves
      }
    }
    findVideo();
    return () => {
      cancelled = true;
    };
  }, [isVideo, current?.fileUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !ready) return;

    function onPlay() {
      setPlaying(true);
    }
    function onPause() {
      setPlaying(false);
    }
    function onTimeUpdate() {
      if (!scrubbing) setCurrentTime(video.currentTime);
    }
    function onLoadedMetadata() {
      setDuration(video.duration || 0);
    }
    function onVolumeChange() {
      setMuted(video.muted);
      setVolume(video.volume);
    }

    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("timeupdate", onTimeUpdate);
    video.addEventListener("loadedmetadata", onLoadedMetadata);
    video.addEventListener("volumechange", onVolumeChange);
    return () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("timeupdate", onTimeUpdate);
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      video.removeEventListener("volumechange", onVolumeChange);
    };
  }, [ready, scrubbing]);

  // The library's VideoSlide component recalculates and re-applies its own
  // inline width/height on every render it does (window resize, fullscreen
  // toggle, etc), unlike the thumbnail button which the library never
  // inline-sizes at all — so a one-time imperative style mutation here would
  // just get silently clobbered the next time that happens. Writing the
  // computed size to CSS custom properties instead survives that: React
  // only reconciles the literal `style.width`/`style.height` props it set,
  // never touches an unrelated custom property, and the !important rule in
  // media-viewer.global.scss consuming it always wins regardless of what
  // pixel value the library keeps re-asserting on its own style prop.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !ready) return;
    const container = video.closest(".yarl__video_container");
    if (!container) return;

    const aspect = (current?.width || video.videoWidth || 16) / (current?.height || video.videoHeight || 9);

    function applySize() {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const containerAspect = rect.width / rect.height;
      let width;
      let height;
      if (aspect > containerAspect) {
        width = rect.width;
        height = rect.width / aspect;
      } else {
        height = rect.height;
        width = rect.height * aspect;
      }
      video.style.setProperty("--video-computed-width", `${width}px`);
      video.style.setProperty("--video-computed-height", `${height}px`);
    }

    applySize();
    const observer = new ResizeObserver(applySize);
    observer.observe(container);
    return () => observer.disconnect();
  }, [ready, current?.width, current?.height]);

  if (!isVideo || !ready || !portalTarget) return null;

  const progress = duration > 0 ? currentTime / duration : 0;

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }

  function toggleMute() {
    const video = videoRef.current;
    if (video) video.muted = !video.muted;
  }

  function handleVolumeInput(e) {
    const video = videoRef.current;
    if (!video) return;
    const next = Number(e.target.value) / 100;
    video.volume = next;
    // Dragging to 0 mutes (matches every native player); dragging back up
    // from 0 un-mutes — otherwise raising the slider while still muted
    // would silently do nothing audible, which reads as broken.
    video.muted = next === 0;
  }

  function handleSeekInput(e) {
    const video = videoRef.current;
    if (!video || !duration) return;
    const next = (Number(e.target.value) / 1000) * duration;
    setCurrentTime(next);
  }

  function commitSeek(e) {
    const video = videoRef.current;
    if (video && duration) video.currentTime = (Number(e.target.value) / 1000) * duration;
    setScrubbing(false);
  }

  function toggleFullscreen() {
    // Fullscreening the raw <video> element itself (rather than a wrapping
    // container) makes some browsers show their own native video chrome
    // over it regardless of the controls attribute, and it would also take
    // this custom bar off-screen — only the fullscreen element and its own
    // descendants stay visible in fullscreen, and this bar isn't a
    // descendant of the <video>. Fullscreening the whole lightbox portal
    // instead avoids both problems: no native browser video UI appears,
    // and the bar (now portaled inside that same portal, see portalTarget
    // above) stays visible and correctly stacked.
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      portalTarget?.requestFullscreen?.().catch(() => {});
    }
  }

  return createPortal(
    <div className={styles.videoControls}>
      <button type="button" className={styles.videoControlButton} onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
        {playing ? <Pause size={16} /> : <Play size={16} />}
      </button>
      <span className={styles.videoTime}>{formatTime(currentTime)}</span>
      <input
        type="range"
        min={0}
        max={1000}
        value={Math.round(progress * 1000)}
        onChange={handleSeekInput}
        onMouseDown={() => setScrubbing(true)}
        onMouseUp={commitSeek}
        onTouchStart={() => setScrubbing(true)}
        onTouchEnd={commitSeek}
        className={styles.videoSeek}
        style={{ "--video-progress": `${progress * 100}%` }}
        aria-label="Seek"
      />
      <span className={styles.videoTime}>{formatTime(duration)}</span>
      <button type="button" className={styles.videoControlButton} onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"}>
        {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
      </button>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round((muted ? 0 : volume) * 100)}
        onChange={handleVolumeInput}
        className={styles.volumeSlider}
        style={{ "--volume-level": `${(muted ? 0 : volume) * 100}%` }}
        aria-label="Volume"
      />
      <button type="button" className={styles.videoControlButton} onClick={toggleFullscreen} aria-label="Fullscreen">
        <Maximize size={16} />
      </button>
    </div>,
    portalTarget
  );
}
