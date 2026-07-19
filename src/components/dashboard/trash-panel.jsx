"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, RotateCcw, Trash2 } from "lucide-react";
import { useTrash, useRestoreMedia } from "@/hooks/useMediaLibrary";
import { useDeleteMedia } from "@/hooks/useDayMedia";
import { useRubberBandSelect } from "@/hooks/useRubberBandSelect";
import { runBulkAction, bulkFailureMessage } from "@/lib/bulkAction";
import { MediaPreviewLightbox } from "@/components/dashboard/media-preview-lightbox";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import styles from "@/components/dashboard/trash-panel.module.scss";

const PAGE_SIZE = 24;

export function TrashPanel({ slug, canRestore }) {
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(new Set());
  const [previewIndex, setPreviewIndex] = useState(null);
  const { data, isLoading, isFetching } = useTrash(slug, { page, limit: PAGE_SIZE });
  const media = data?.media;
  const pageCount = data?.pageCount ?? 1;
  const restoreMedia = useRestoreMedia(slug);
  const deleteMedia = useDeleteMedia();

  function openPreview(id) {
    const idx = (media ?? []).findIndex((item) => item.id === id);
    if (idx >= 0) setPreviewIndex(idx);
  }

  const { containerRef, onPointerDown, selectionRect } = useRubberBandSelect({
    selected,
    setSelected,
    onPreview: openPreview,
  });

  async function handleRestore(id) {
    try {
      await restoreMedia.mutateAsync(id);
      toast.success("Restored");
    } catch (err) {
      toast.error(err.message);
    }
  }

  const allOnPageSelected = Boolean(media?.length) && media.every((item) => selected.has(item.id));

  function toggleSelectAll() {
    setSelected(allOnPageSelected ? new Set() : new Set((media ?? []).map((item) => item.id)));
  }

  async function bulkRestore() {
    const ids = [...selected];
    const { succeeded, failed, firstError } = await runBulkAction(ids, (id) => restoreMedia.mutateAsync(id));
    if (failed.length) toast.error(bulkFailureMessage("restored", ids, failed, firstError));
    if (succeeded.length) toast.success(`Restored ${succeeded.length} item${succeeded.length === 1 ? "" : "s"}`);
    // Only the items that actually went through get deselected — a failed
    // one stays selected so it's visibly still there, not silently dropped
    // from the selection as if the action had succeeded on it too.
    setSelected(new Set(failed));
  }

  async function bulkDelete() {
    const ids = [...selected];
    const { succeeded, failed, firstError } = await runBulkAction(ids, (id) => deleteMedia.mutateAsync(id));
    if (failed.length) toast.error(bulkFailureMessage("deleted", ids, failed, firstError));
    if (succeeded.length) {
      toast.success(`Permanently deleted ${succeeded.length} item${succeeded.length === 1 ? "" : "s"}`);
    }
    setSelected(new Set(failed));
  }

  if (isLoading) {
    return (
      <div className={styles.grid}>
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className={styles.skeletonTile} />
        ))}
      </div>
    );
  }

  if (media?.length === 0) {
    return <p className={styles.emptyState}>Trash is empty.</p>;
  }

  return (
    <div>
      <p className={styles.helperText}>
        Items are permanently deleted 30 days after being moved to trash.
      </p>

      {canRestore && selected.size > 0 && (
        <div className={styles.selectionBar}>
          <div className={styles.selectionLeft}>
            <Button size="sm" variant="outline" onClick={toggleSelectAll}>
              {allOnPageSelected ? "Deselect all" : "Select all"}
            </Button>
            <span className={styles.selectionCount}>{selected.size} selected</span>
          </div>

          <div className={styles.selectionActions}>
            <Button size="sm" variant="secondary" onClick={bulkRestore}>
              <RotateCcw size={14} /> Restore selected
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="destructive">
                  <Trash2 size={14} /> Delete selected
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    Permanently delete {selected.size} item{selected.size === 1 ? "" : "s"}?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    This cannot be undone. The selected files will be permanently removed from
                    storage and cannot be recovered.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={bulkDelete}>Delete permanently</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Extends past this panel's own content width into the manage-
          timeline page's side padding (see .dragSurface) — without this,
          pressing down in what still visually reads as "the grid area" but
          falls in that padding never reached the grid element at all, so a
          drag started there did nothing. containerRef/onPointerDown live
          here now, not on .grid, so the whole padded width is live. */}
      <div ref={containerRef} className={styles.dragSurface} onPointerDown={canRestore ? onPointerDown : undefined}>
        <div className={styles.grid}>
          {media?.map((item) => (
            <div
              key={item.id}
              data-drag-select-id={item.id}
              className={cn(styles.tile, selected.has(item.id) && styles.tileSelected)}
            >
              {item.thumbnailUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.thumbnailUrl}
                  alt=""
                  className={styles.thumbnail}
                  draggable={false}
                />
              )}
              {canRestore && (
                <div className={styles.restoreOverlay}>
                  <Button
                    size="sm"
                    variant="glass"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRestore(item.id);
                    }}
                    disabled={restoreMedia.isPending}
                  >
                    {restoreMedia.isPending ? (
                      <Loader2 size={14} className={styles.spinIcon} />
                    ) : (
                      <RotateCcw size={14} />
                    )}
                    Restore
                  </Button>
                </div>
              )}
            </div>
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
      </div>

      <Pagination
        page={page}
        pageCount={pageCount}
        onPageChange={setPage}
        isLoading={isFetching}
        className={styles.pagination}
      />

      <MediaPreviewLightbox
        media={media ?? []}
        index={previewIndex}
        onClose={() => setPreviewIndex(null)}
        onIndexChange={setPreviewIndex}
      />
    </div>
  );
}
