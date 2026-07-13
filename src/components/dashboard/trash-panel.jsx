"use client";

import { toast } from "sonner";
import { Loader2, RotateCcw } from "lucide-react";
import { useTrash, useRestoreMedia } from "@/hooks/useMediaLibrary";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import styles from "@/components/dashboard/trash-panel.module.scss";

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
      <div className={styles.grid}>
        {media?.map((item) => (
          <div key={item.id} className={styles.tile}>
            {item.thumbnailUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.thumbnailUrl} alt="" className={styles.thumbnail} />
            )}
            {canRestore && (
              <div className={styles.restoreOverlay}>
                <Button size="sm" variant="glass" onClick={() => handleRestore(item.id)} disabled={restoreMedia.isPending}>
                  {restoreMedia.isPending ? <Loader2 size={14} className={styles.spinIcon} /> : <RotateCcw size={14} />}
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
