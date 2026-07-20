"use client";

import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { Eye, Lock, Users } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useTimelineViewers, useUnlockViewers } from "@/hooks/useViewers";
import { useCreditConfirm } from "@/hooks/useCreditConfirm";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import styles from "./viewers-panel.module.scss";

function initials(name = "") {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

export function ViewersPanel({ slug }) {
  const { refreshUser } = useAuth();
  const { data, isLoading } = useTimelineViewers(slug);
  const unlock = useUnlockViewers(slug);
  const { confirmSpend, dialog: creditConfirmDialog } = useCreditConfirm();

  async function handleUnlock() {
    const ok = await confirmSpend({
      cost: data.priceCredits,
      description: `Unlock the viewer list for this timeline, permanently, for ${data.priceCredits} credits.`,
    });
    if (!ok) return;

    try {
      await unlock.mutateAsync();
      await refreshUser();
      toast.success("Viewer list unlocked");
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (isLoading) {
    return (
      <div className={styles.wrapper}>
        <Skeleton className={styles.skeletonCard} />
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <Card>
        <CardHeader>
          <CardTitle>Anonymous views</CardTitle>
          <CardDescription>
            Visitors who viewed this timeline without logging in — never attributable to a person, so this count is
            always visible.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className={styles.guestCountRow}>
            <Eye size={16} className={styles.guestCountIcon} />
            <span className={styles.guestCountValue}>{data?.guestViewCount ?? 0}</span>
            <span className={styles.guestCountLabel}>anonymous views</span>
          </div>
        </CardContent>
      </Card>

      {!data?.unlocked ? (
        <Card>
          <CardHeader>
            <CardTitle>Who viewed this timeline</CardTitle>
            <CardDescription>
              See every logged-in person who's viewed this timeline, and when they last did — a one-time unlock, paid
              from your own credit balance.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className={styles.lockedRow}>
              <span className={styles.lockedIcon}>
                <Lock size={18} />
              </span>
              <Button onClick={handleUnlock} disabled={unlock.isPending}>
                Unlock for {data?.priceCredits ?? "…"} credits
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Who viewed this timeline</CardTitle>
            <CardDescription>Sorted by most recent view.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.namedViewers.length === 0 ? (
              <div className={styles.emptyState}>
                <Users size={20} className={styles.emptyIcon} />
                <p>No one has viewed this timeline yet.</p>
              </div>
            ) : (
              <div className={styles.viewerList}>
                {data.namedViewers.map((v) => (
                  <div key={v.userId} className={styles.viewerRow}>
                    <div className={styles.viewerInfo}>
                      <Avatar>
                        <AvatarFallback>{initials(v.name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className={styles.viewerName}>{v.name}</p>
                        <p className={styles.viewerEmail}>{v.email}</p>
                      </div>
                    </div>
                    <div className={styles.viewerMeta}>
                      <span className={styles.viewCount}>
                        {v.viewCount} {v.viewCount === 1 ? "view" : "views"}
                      </span>
                      <span className={styles.lastViewed}>
                        {formatDistanceToNow(new Date(v.lastViewedAt), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
      {creditConfirmDialog}
    </div>
  );
}
