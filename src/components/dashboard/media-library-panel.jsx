"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AlertCircle, Clock, Heart, Trash2, Upload as UploadIcon } from "lucide-react";
import { useMediaLibrary } from "@/hooks/useMediaLibrary";
import { useUpdateMedia, useDeleteMedia } from "@/hooks/useDayMedia";
import { useUpload } from "@/hooks/useUpload";
import { UploadQueuePanel } from "@/components/upload/upload-queue-panel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import styles from "@/components/dashboard/media-library-panel.module.scss";

export function MediaLibraryPanel({ slug, canUpload }) {
  const { data: media, isLoading } = useMediaLibrary(slug);
  const [selected, setSelected] = useState(new Set());
  const updateMedia = useUpdateMedia();
  const deleteMedia = useDeleteMedia();
  const { queue, enqueue, clear } = useUpload(slug);

  function toggleSelect(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function bulkFavorite() {
    const ids = [...selected];
    const results = await Promise.allSettled(ids.map((id) => updateMedia.mutateAsync({ id, favorite: true })));
    const failed = results.filter((r) => r.status === "rejected").length;
    if (failed) toast.error(`${failed} item${failed === 1 ? "" : "s"} could not be favorited`);
    if (failed < ids.length) toast.success(`Favorited ${ids.length - failed} item${ids.length - failed === 1 ? "" : "s"}`);
    setSelected(new Set());
  }

  async function bulkDelete() {
    const ids = [...selected];
    const results = await Promise.allSettled(ids.map((id) => deleteMedia.mutateAsync(id)));
    const failed = results.filter((r) => r.status === "rejected").length;
    if (failed) toast.error(`${failed} item${failed === 1 ? "" : "s"} could not be deleted`);
    if (failed < ids.length) toast.success(`Moved ${ids.length - failed} item${ids.length - failed === 1 ? "" : "s"} to trash`);
    setSelected(new Set());
  }

  return (
    <div className={styles.wrapper}>
      {canUpload && (
        <label className={styles.uploadLabel}>
          <UploadIcon size={16} />
          Click to upload, or drag files onto the timeline
          <input
            type="file"
            multiple
            accept="image/*,video/*"
            className={styles.hiddenInput}
            onChange={(e) => {
              if (e.target.files?.length) enqueue(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      )}

      {selected.size > 0 && (
        <div className={styles.selectionBar}>
          <span className={styles.selectionCount}>{selected.size} selected</span>
          <div className={styles.selectionActions}>
            <Button size="sm" variant="secondary" onClick={bulkFavorite}>
              <Heart size={14} /> Favorite
            </Button>
            <Button size="sm" variant="destructive" onClick={bulkDelete}>
              <Trash2 size={14} /> Delete
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
          </div>
        </div>
      )}

      {isLoading && (
        <div className={styles.grid}>
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className={styles.skeletonTile} />
          ))}
        </div>
      )}

      {!isLoading && media?.length === 0 && (
        <p className={styles.emptyState}>No media uploaded yet.</p>
      )}

      {media?.length > 0 && (
        <div className={styles.grid}>
          {media.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={!canUpload}
              onClick={() => canUpload && toggleSelect(item.id)}
              className={cn(
                styles.tile,
                selected.has(item.id) && styles.tileSelected,
                !canUpload && styles.tileDisabled
              )}
            >
              {item.thumbnailUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.thumbnailUrl} alt="" className={styles.thumbnail} />
              )}
              {item.processingStatus !== "ready" && (
                <div className={styles.processingOverlay}>
                  {item.processingStatus === "failed" ? (
                    <AlertCircle size={20} className={styles.errorIcon} />
                  ) : (
                    <Clock size={20} className={styles.pendingIcon} />
                  )}
                </div>
              )}
              {item.favorite && <Heart size={14} className={styles.favoriteIcon} />}
              {item.processingStatus !== "ready" && (
                <Badge
                  variant={item.processingStatus === "failed" ? "destructive" : "secondary"}
                  className={styles.statusBadge}
                >
                  {item.processingStatus}
                </Badge>
              )}
            </button>
          ))}
        </div>
      )}

      <UploadQueuePanel queue={queue} onClear={clear} />
    </div>
  );
}
