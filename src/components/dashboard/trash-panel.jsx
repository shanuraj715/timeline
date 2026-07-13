"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, RotateCcw, Trash2 } from "lucide-react";
import { useTrash, useRestoreMedia } from "@/hooks/useMediaLibrary";
import { useDeleteMedia } from "@/hooks/useDayMedia";
import { useRubberBandSelect } from "@/hooks/useRubberBandSelect";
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
    const results = await Promise.allSettled(ids.map((id) => restoreMedia.mutateAsync(id)));
    const failed = results.filter((r) => r.status === "rejected").length;
    if (failed) toast.error(`${failed} item${failed === 1 ? "" : "s"} could not be restored`);
    if (failed < ids.length) {
      toast.success(`Restored ${ids.length - failed} item${ids.length - failed === 1 ? "" : "s"}`);
    }
    setSelected(new Set());
  }

  async function bulkDelete() {
    const ids = [...selected];
    const results = await Promise.allSettled(ids.map((id) => deleteMedia.mutateAsync(id)));
    const failed = results.filter((r) => r.status === "rejected").length;
    if (failed) toast.error(`${failed} item${failed === 1 ? "" : "s"} could not be deleted`);
    if (failed < ids.length) {
      toast.success(
        `Permanently deleted ${ids.length - failed} item${ids.length - failed === 1 ? "" : "s"}`
      );
    }
    setSelected(new Set());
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

      <div
        ref={containerRef}
        className={styles.grid}
        onPointerDown={canRestore ? onPointerDown : undefined}
      >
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
