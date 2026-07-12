"use client";

import { toast } from "sonner";
import { Loader2, RotateCcw } from "lucide-react";
import { useTrash, useRestoreMedia } from "@/hooks/useMediaLibrary";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function TrashPanel({ slug, canRestore }) {
  const { data: media, isLoading } = useTrash(slug);
  const restoreMedia = useRestoreMedia(slug);

  async function handleRestore(id) {
    try {
      await restoreMedia.mutateAsync(id);
      toast.success("Restored");
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="aspect-square rounded-xl" />
        ))}
      </div>
    );
  }

  if (media?.length === 0) {
    return <p className="py-12 text-center text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">Trash is empty.</p>;
  }

  return (
    <div>
      <p className="mb-4 text-xs text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
        Items are permanently deleted 30 days after being moved to trash.
      </p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
        {media?.map((item) => (
          <div key={item.id} className="group relative aspect-square overflow-hidden rounded-xl bg-black/5 dark:bg-white/10">
            {item.thumbnailUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.thumbnailUrl} alt="" className="h-full w-full object-cover opacity-70" />
            )}
            {canRestore && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition-opacity group-hover:opacity-100">
                <Button size="sm" variant="glass" onClick={() => handleRestore(item.id)} disabled={restoreMedia.isPending}>
                  {restoreMedia.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                  Restore
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
