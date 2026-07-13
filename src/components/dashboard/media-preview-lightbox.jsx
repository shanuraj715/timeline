"use client";

import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Video from "yet-another-react-lightbox/plugins/video";
import "yet-another-react-lightbox/styles.css";
// Reuses the same glassmorphism reskin the main timeline viewer uses for
// this third-party library — see that file for why it's a plain (non
// -module) stylesheet rather than *.module.scss.
import "@/components/viewer/media-viewer.global.scss";

function toSlide(item) {
  if (item.type === "video") {
    return {
      type: "video",
      width: item.width || 1920,
      height: item.height || 1080,
      poster: item.thumbnailUrl || undefined,
      sources: [{ src: item.fileUrl }],
    };
  }
  return {
    src: item.previewUrl || item.fileUrl,
    width: item.width || 1600,
    height: item.height || 1200,
  };
}

/**
 * Lightweight image/video preview for a flat, already-loaded list of media
 * (a single paginated page in the Library/Trash tabs) — unlike the main
 * timeline's MediaViewer, there's no day-by-day navigation here, just the
 * items already on screen.
 */
export function MediaPreviewLightbox({ media, index, onClose, onIndexChange }) {
  if (index === null || index === undefined) return null;

  const slides = media.map(toSlide);

  return (
    <Lightbox
      open
      close={onClose}
      index={index}
      slides={slides}
      on={{ view: ({ index: i }) => onIndexChange?.(i) }}
      plugins={[Zoom, Video]}
      zoom={{ maxZoomPixelRatio: 4, scrollToZoom: true }}
      styles={{ container: { backgroundColor: "rgba(0,0,0,0.92)" } }}
    />
  );
}
