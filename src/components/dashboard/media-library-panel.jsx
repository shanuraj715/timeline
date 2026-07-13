"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AlertCircle, Clock, Heart, Square, SquareCheck, Trash2, Upload as UploadIcon } from "lucide-react";
import { useMediaLibrary } from "@/hooks/useMediaLibrary";
import { useUpdateMedia, useDeleteMedia } from "@/hooks/useDayMedia";
import { useUpload } from "@/components/providers/upload-provider";
import { useRubberBandSelect } from "@/hooks/useRubberBandSelect";
import { MediaPreviewLightbox } from "@/components/dashboard/media-preview-lightbox";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import { cn } from "@/lib/utils";
import styles from "@/components/dashboard/media-library-panel.module.scss";

const PAGE_SIZE = 24;

export function MediaLibraryPanel({ slug, canUpload }) {
  const [page, setPage] = useState(1);
  const { data, isLoading, isFetching } = useMediaLibrary(slug, { page, limit: PAGE_SIZE });
  const media = data?.media;
  const pageCount = data?.pageCount ?? 1;
  const [selected, setSelected] = useState(new Set());
  const [previewIndex, setPreviewIndex] = useState(null);
  const updateMedia = useUpdateMedia();
  const deleteMedia = useDeleteMedia();
  const { enqueue } = useUpload(slug);

  function openPreview(id) {
    const idx = (media ?? []).findIndex((item) => item.id === id);
    if (idx >= 0) setPreviewIndex(idx);
  }

  const { containerRef, onPointerDown, selectionRect } = useRubberBandSelect({
    selected,
    setSelected,
    onPreview: openPreview,
  });

  function toggleSelect(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Native <button> click events also fire from a keyboard Enter/Space on
  // the focused tile — those have event.detail === 0, unlike a real mouse
  // click (detail >= 1), which is already fully handled by the pointer
  // -based drag/select logic above. This branch exists purely so keyboard
  // users retain the same click-to-preview / ctrl+click-to-select behavior.
  function handleTileClick(id) {
    return (e) => {
      if (e.detail !== 0) return;
      if (e.ctrlKey || e.metaKey) toggleSelect(id);
      else openPreview(id);
    };
  }

  const allOnPageSelected = Boolean(media?.length) && media.every((item) => selected.has(item.id));

  function toggleSelectAll() {
    if (!media?.length) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        for (const item of media) next.delete(item.id);
      } else {
        for (const item of media) next.add(item.id);
      }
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

      {canUpload && selected.size > 0 && (
        <div className={styles.selectionBar}>
          <div className={styles.selectionLeft}>
            <Button size="sm" variant="outline" onClick={toggleSelectAll}>
              {allOnPageSelected ? <SquareCheck size={14} /> : <Square size={14} />}
              {allOnPageSelected ? "Deselect all" : "Select all"}
            </Button>
            <span className={styles.selectionCount}>{selected.size} selected</span>
          </div>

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
        <div
          ref={containerRef}
          className={styles.grid}
          onPointerDown={canUpload ? onPointerDown : undefined}
        >
          {media.map((item) => (
            <button
              key={item.id}
              type="button"
              data-drag-select-id={item.id}
              disabled={!canUpload}
              aria-pressed={canUpload ? selected.has(item.id) : undefined}
              onClick={canUpload ? handleTileClick(item.id) : undefined}
              className={cn(
                styles.tile,
                selected.has(item.id) && styles.tileSelected,
                !canUpload && styles.tileDisabled
              )}
            >
              {item.thumbnailUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.thumbnailUrl} alt="" className={styles.thumbnail} draggable={false} />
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

          {selectionRect && (
            <div
              className={styles.marquee}
              style={{
                left: selectionRect.left,
                top: selectionRect.top,
                width: selectionRect.width,
                height: selectionRect.height,
              }}
            />
          )}
        </div>
      )}

      {media?.length > 0 && (
        <Pagination page={page} pageCount={pageCount} onPageChange={setPage} isLoading={isFetching} />
      )}

      <MediaPreviewLightbox
        media={media ?? []}
        index={previewIndex}
        onClose={() => setPreviewIndex(null)}
        onIndexChange={setPreviewIndex}
      />
    </div>
  );
}
