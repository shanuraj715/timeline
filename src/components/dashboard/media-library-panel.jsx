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
    <div className="flex flex-col gap-4">
      {canUpload && (
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-black/15 dark:border-white/20 py-6 text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark) hover:bg-black/3 dark:hover:bg-white/5">
          <UploadIcon className="h-4 w-4" />
          Click to upload, or drag files onto the timeline
          <input
            type="file"
            multiple
            accept="image/*,video/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) enqueue(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      )}

      {selected.size > 0 && (
        <div className="flex items-center justify-between rounded-xl bg-(--color-accent-soft) dark:bg-(--color-accent-soft-dark) px-4 py-2.5">
          <span className="text-sm font-medium text-(--color-accent)">{selected.size} selected</span>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={bulkFavorite}>
              <Heart className="h-3.5 w-3.5" /> Favorite
            </Button>
            <Button size="sm" variant="destructive" onClick={bulkDelete}>
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
          </div>
        </div>
      )}

      {isLoading && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square rounded-xl" />
          ))}
        </div>
      )}

      {!isLoading && media?.length === 0 && (
        <p className="py-12 text-center text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">No media uploaded yet.</p>
      )}

      {media?.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
          {media.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={!canUpload}
              onClick={() => canUpload && toggleSelect(item.id)}
              className={cn(
                "group relative aspect-square overflow-hidden rounded-xl border-2 bg-black/5 dark:bg-white/10",
                selected.has(item.id) ? "border-(--color-accent)" : "border-transparent",
                !canUpload && "cursor-default"
              )}
            >
              {item.thumbnailUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.thumbnailUrl} alt="" className="h-full w-full object-cover" />
              )}
              {item.processingStatus !== "ready" && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                  {item.processingStatus === "failed" ? (
                    <AlertCircle className="h-5 w-5 text-(--color-danger)" />
                  ) : (
                    <Clock className="h-5 w-5 animate-pulse text-white" />
                  )}
                </div>
              )}
              {item.favorite && <Heart className="absolute right-1.5 top-1.5 h-3.5 w-3.5 fill-white text-white" />}
              {item.processingStatus !== "ready" && (
                <Badge
                  variant={item.processingStatus === "failed" ? "destructive" : "secondary"}
                  className="absolute bottom-1.5 left-1.5 text-[9px]"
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
