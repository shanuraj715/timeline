"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { useUpdateMedia } from "@/hooks/useDayMedia";
import { cn } from "@/lib/utils";
import styles from "@/components/viewer/media-caption-bar.module.scss";

// The always-visible caption line "below the media" the user asked for —
// distinct from the Info side panel's own title/description fields, which
// stay hidden until that panel is opened. Portaled to document.body for the
// same reason as .themeChip/.videoControls in media-viewer.jsx: the
// lightbox library portals its own chrome there too, so a body-level
// sibling is what actually gets to paint above it. `hasVideoControls`
// shifts this bar up so it docks above that bar instead of overlapping it.
export function MediaCaptionBar({ media, canEdit, hasVideoControls }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(media.caption || "");
  const inputRef = useRef(null);
  const updateMedia = useUpdateMedia();

  useEffect(() => {
    setValue(media.caption || "");
    setEditing(false);
  }, [media.id, media.caption]);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  async function commit() {
    setEditing(false);
    const trimmed = value.trim();
    if (trimmed === (media.caption || "")) return;
    try {
      await updateMedia.mutateAsync({ id: media.id, caption: trimmed });
    } catch (err) {
      toast.error(err.message || "Couldn't save that caption");
      setValue(media.caption || "");
    }
  }

  function cancel() {
    setValue(media.caption || "");
    setEditing(false);
  }

  if (!canEdit && !media.caption) return null;

  return createPortal(
    <div className={cn(styles.bar, hasVideoControls && styles.barAboveControls)}>
      {editing ? (
        <input
          ref={inputRef}
          type="text"
          value={value}
          maxLength={300}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            else if (e.key === "Escape") cancel();
          }}
          className={styles.input}
        />
      ) : (
        <button
          type="button"
          disabled={!canEdit}
          onClick={() => canEdit && setEditing(true)}
          className={cn(styles.text, !media.caption && styles.placeholder)}
        >
          {media.caption || "Add a caption"}
        </button>
      )}
    </div>,
    document.body
  );
}
