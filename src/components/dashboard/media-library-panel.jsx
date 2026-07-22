"use client";

import { useState } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  AlertCircle,
  CalendarClock,
  Clock,
  HardDrive,
  Heart,
  MessageSquareText,
  PencilLine,
  Square,
  SquareCheck,
  Trash2,
  Upload as UploadIcon,
} from "lucide-react";
import { useMediaLibrary, useRestoreMedia } from "@/hooks/useMediaLibrary";
import { useUpdateMedia, useDeleteMedia } from "@/hooks/useDayMedia";
import { useUpload } from "@/components/providers/upload-provider";
import { runBulkAction, bulkFailureMessage } from "@/lib/bulkAction";
import { useRubberBandSelect } from "@/hooks/useRubberBandSelect";
import { formatBytes } from "@/lib/format";
import { MediaPreviewLightbox } from "@/components/dashboard/media-preview-lightbox";
import { BulkEditMetadataDialog } from "@/components/dashboard/bulk-edit-metadata-dialog";
import { EditCaptionDialog } from "@/components/dashboard/edit-caption-dialog";
import { EditDateTimeDialog } from "@/components/dashboard/edit-date-time-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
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
  const [editMetadataOpen, setEditMetadataOpen] = useState(false);
  const [captionItem, setCaptionItem] = useState(null);
  const [dateTimeItem, setDateTimeItem] = useState(null);
  const updateMedia = useUpdateMedia();
  const deleteMedia = useDeleteMedia();
  const restoreMedia = useRestoreMedia(slug);
  const { enqueue } = useUpload(slug);

  async function handleSaveCaption(caption) {
    try {
      await updateMedia.mutateAsync({ id: captionItem.id, caption });
      toast.success("Caption saved");
      setCaptionItem(null);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleSaveDateTime(date) {
    try {
      await updateMedia.mutateAsync({ id: dateTimeItem.id, captureDate: date.toISOString() });
      toast.success("Date & time saved");
      setDateTimeItem(null);
    } catch (err) {
      toast.error(err.message);
    }
  }

  // No confirmation prompt — trash is already a 30-day-recoverable holding
  // area (see the Trash tab), so the extra "are you sure?" step here would
  // just be friction. The undo action on the toast is the actual safety net.
  async function handleMoveToTrash(item) {
    try {
      await deleteMedia.mutateAsync(item.id);
      toast("Moved to trash", {
        action: {
          label: "Undo",
          onClick: async () => {
            try {
              await restoreMedia.mutateAsync(item.id);
              toast.success("Restored");
            } catch (err) {
              toast.error(err.message);
            }
          },
        },
      });
    } catch (err) {
      toast.error(err.message);
    }
  }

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
    const { succeeded, failed, firstError } = await runBulkAction(ids, (id) =>
      updateMedia.mutateAsync({ id, favorite: true })
    );
    if (failed.length) toast.error(bulkFailureMessage("favorited", ids, failed, firstError));
    if (succeeded.length) toast.success(`Favorited ${succeeded.length} item${succeeded.length === 1 ? "" : "s"}`);
    // Only the items that actually went through get deselected — a failed
    // one stays selected so it's visibly still there, not silently dropped
    // from the selection as if the action had succeeded on it too.
    setSelected(new Set(failed));
  }

  async function bulkDelete() {
    const ids = [...selected];
    const { succeeded, failed, firstError } = await runBulkAction(ids, (id) => deleteMedia.mutateAsync(id));
    if (failed.length) toast.error(bulkFailureMessage("deleted", ids, failed, firstError));
    if (succeeded.length) toast.success(`Moved ${succeeded.length} item${succeeded.length === 1 ? "" : "s"} to trash`);
    setSelected(new Set(failed));
  }

  // Tags/people are merged per item (each selected item keeps whatever it
  // already had, plus whatever's being added here) rather than sent as one
  // shared payload — PATCH /api/media/:id replaces the whole tags/people
  // array wholesale, so blindly sending the same array to every selected
  // item would wipe out anything already on a given photo that isn't in
  // this batch's list. media is already the full serialized items for the
  // current page (selection never spans pages), so each item's current
  // tags/people/location are already right here, no extra fetch needed.
  async function bulkEditMetadata({ addTags, addPeople, setLocationName }) {
    const ids = [...selected];
    const byId = new Map((media ?? []).map((item) => [item.id, item]));

    const { succeeded, failed, firstError } = await runBulkAction(ids, (id) => {
      const item = byId.get(id);
      const payload = {};
      if (addTags.length) payload.tags = [...new Set([...(item?.tags ?? []), ...addTags])];
      if (addPeople.length) payload.people = [...new Set([...(item?.people ?? []), ...addPeople])];
      if (setLocationName) payload.location = { ...item?.location, name: setLocationName };
      return updateMedia.mutateAsync({ id, ...payload });
    });

    if (failed.length) toast.error(bulkFailureMessage("updated", ids, failed, firstError));
    if (succeeded.length) toast.success(`Updated ${succeeded.length} item${succeeded.length === 1 ? "" : "s"}`);
    setSelected(new Set(failed));
    if (!failed.length) setEditMetadataOpen(false);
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
            <Button size="sm" variant="secondary" onClick={() => setEditMetadataOpen(true)}>
              <PencilLine size={14} /> Edit
            </Button>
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

      {/* Extends past this panel's own content width into the manage-
          timeline page's side padding (see .dragSurface) — without this,
          pressing down in what still visually reads as "the grid area" but
          falls in that padding never reached the grid element at all, so a
          drag started there did nothing. containerRef/onPointerDown live
          here now, not on .grid, so the whole padded width is live. */}
      <div ref={containerRef} className={styles.dragSurface} onPointerDown={canUpload ? onPointerDown : undefined}>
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
            {media.map((item) => {
              const tileButton = (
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
              );

              // Viewers get the plain (disabled) tile — every context-menu
              // action needs editMediaMetadata/deleteMedia, the same tier as
              // canUpload, so there's nothing for a viewer's right-click to do.
              if (!canUpload) return tileButton;

              return (
                <ContextMenu key={item.id}>
                  <ContextMenuTrigger asChild>{tileButton}</ContextMenuTrigger>
                  <ContextMenuContent>
                    <ContextMenuLabel className={styles.menuInfo}>
                      <span className={styles.menuInfoRow}>
                        <UploadIcon size={13} />
                        {format(new Date(item.uploadDate || item.createdAt), "MMM d, yyyy 'at' h:mm a")}
                      </span>
                      <span className={styles.menuInfoRow}>
                        <HardDrive size={13} />
                        {formatBytes(item.size)}
                      </span>
                    </ContextMenuLabel>
                    <ContextMenuSeparator />
                    <ContextMenuItem onSelect={() => setCaptionItem(item)}>
                      <MessageSquareText size={14} /> Edit caption
                    </ContextMenuItem>
                    <ContextMenuItem onSelect={() => setDateTimeItem(item)}>
                      <CalendarClock size={14} /> Modify date/time
                    </ContextMenuItem>
                    <ContextMenuSeparator />
                    <ContextMenuItem destructive onSelect={() => handleMoveToTrash(item)}>
                      <Trash2 size={14} /> Move to trash
                    </ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
              );
            })}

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
      </div>

      {media?.length > 0 && (
        <Pagination page={page} pageCount={pageCount} onPageChange={setPage} isLoading={isFetching} />
      )}

      <MediaPreviewLightbox
        media={media ?? []}
        index={previewIndex}
        onClose={() => setPreviewIndex(null)}
        onIndexChange={setPreviewIndex}
      />

      <BulkEditMetadataDialog
        open={editMetadataOpen}
        onOpenChange={setEditMetadataOpen}
        count={selected.size}
        onApply={bulkEditMetadata}
        isSubmitting={updateMedia.isPending}
      />

      <EditCaptionDialog
        open={Boolean(captionItem)}
        onOpenChange={(open) => !open && setCaptionItem(null)}
        media={captionItem}
        onSave={handleSaveCaption}
        isSubmitting={updateMedia.isPending}
      />

      <EditDateTimeDialog
        open={Boolean(dateTimeItem)}
        onOpenChange={(open) => !open && setDateTimeItem(null)}
        media={dateTimeItem}
        onSave={handleSaveDateTime}
        isSubmitting={updateMedia.isPending}
      />
    </div>
  );
}
