"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { useTimelineTrash, useRestoreTimeline, usePurgeTimeline } from "@/hooks/useTimelines";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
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
import styles from "./page.module.scss";

function daysLeft(purgeAt) {
  const ms = new Date(purgeAt).getTime() - Date.now();
  return Math.max(Math.ceil(ms / (24 * 60 * 60 * 1000)), 0);
}

function formatDate(d) {
  return new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

const PAGE_SIZE = 24;

export default function TrashPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isFetching } = useTimelineTrash({ page, limit: PAGE_SIZE });
  const timelines = data?.timelines;
  const pageCount = data?.pageCount ?? 1;
  const restoreTimeline = useRestoreTimeline();
  const purgeTimeline = usePurgeTimeline();
  const [purgingId, setPurgingId] = useState(null);

  async function handleRestore(id) {
    try {
      await restoreTimeline.mutateAsync(id);
      toast.success("Timeline restored");
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handlePurge(id) {
    setPurgingId(id);
    try {
      await purgeTimeline.mutateAsync(id);
      toast.success("Timeline permanently deleted");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPurgingId(null);
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <div>
          <Link href="/dashboard" className={styles.backLink}>
            <ArrowLeft size={14} /> Back to dashboard
          </Link>
          <h1 className={styles.title}>Trash</h1>
          <p className={styles.subtitle}>
            Deleted timelines stay here for 30 days, then they and every photo and video in them are
            permanently removed.
          </p>
        </div>
      </div>

      <div className={styles.grid}>
        {isLoading &&
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className={styles.skeletonCard} />)}

        {!isLoading && timelines?.length === 0 && (
          <div className={styles.emptyState}>
            <span className={styles.emptyIconWrap}>
              <Trash2 size={24} className={styles.emptyIcon} />
            </span>
            <p className={styles.emptyText}>Trash is empty.</p>
          </div>
        )}

        {timelines?.map((timeline) => {
          const remaining = daysLeft(timeline.purgeAt);
          const isPurging = purgingId === timeline.id;
          return (
            <Card key={timeline.id} className={styles.card}>
              <CardHeader>
                <CardTitle className={styles.cardTitle}>{timeline.title}</CardTitle>
                <CardDescription>
                  Deleted {formatDate(timeline.deletedAt)} &middot;{" "}
                  {remaining > 0 ? `${remaining} day${remaining === 1 ? "" : "s"} left` : "purging soon"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className={styles.mediaCount}>
                  {timeline.mediaCount} {timeline.mediaCount === 1 ? "memory" : "memories"}
                </p>
              </CardContent>
              {/* Buttons are always visible, not a hover-reveal overlay — this
                  page needs to work identically for a mouse and for touch,
                  and touch has no hover state to reveal them with. */}
              <CardFooter className={styles.cardFooter}>
                <Button
                  variant="secondary"
                  onClick={() => handleRestore(timeline.id)}
                  disabled={restoreTimeline.isPending || isPurging}
                  className={styles.actionButton}
                >
                  {restoreTimeline.isPending && restoreTimeline.variables === timeline.id ? (
                    <Loader2 size={16} className={styles.spinIcon} />
                  ) : (
                    <RotateCcw size={16} />
                  )}
                  Restore
                </Button>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" disabled={isPurging} className={styles.actionButton}>
                      {isPurging ? <Loader2 size={16} className={styles.spinIcon} /> : <Trash2 size={16} />}
                      Delete permanently
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Permanently delete &quot;{timeline.title}&quot;?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This immediately and permanently deletes the timeline and every photo and video in it
                        from storage. This cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handlePurge(timeline.id)}>
                        Delete permanently
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      <Pagination
        page={page}
        pageCount={pageCount}
        onPageChange={setPage}
        isLoading={isFetching}
        className={styles.pagination}
      />
    </div>
  );
}
