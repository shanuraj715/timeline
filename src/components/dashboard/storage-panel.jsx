"use client";

import Link from "next/link";
import { toast } from "sonner";
import { Coins, HardDrive, Loader2 } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useTimelineStorage, usePurchaseStorage } from "@/hooks/useStorage";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import styles from "./storage-panel.module.scss";

function formatBytes(bytes) {
  const mb = bytes / (1024 * 1024);
  return mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(0)} MB`;
}

export function StoragePanel({ slug }) {
  const { user, refreshUser } = useAuth();
  const { data, isLoading } = useTimelineStorage(slug);
  const purchase = usePurchaseStorage(slug);

  async function handlePurchase(planId) {
    try {
      await purchase.mutateAsync(planId);
      await refreshUser();
      toast.success("Storage added");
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

  const usedBytes = data?.usedBytes ?? 0;
  const quotaBytes = data?.quotaBytes ?? 0;
  const percentUsed = quotaBytes > 0 ? Math.min(100, Math.round((usedBytes / quotaBytes) * 100)) : 0;
  const plans = data?.plans ?? [];

  return (
    <div className={styles.wrapper}>
      <Card>
        <CardHeader>
          <CardTitle>Storage used</CardTitle>
          <CardDescription>Photos and videos on this timeline count against its own quota.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className={styles.usageRow}>
            <HardDrive size={16} className={styles.usageIcon} />
            <span className={styles.usageText}>
              {formatBytes(usedBytes)} of {formatBytes(quotaBytes)} used
            </span>
            <span className={styles.usagePercent}>{percentUsed}%</span>
          </div>
          <div className={styles.progressTrack}>
            <div
              className={styles.progressFill}
              style={{ width: `${percentUsed}%` }}
              data-full={percentUsed >= 90 || undefined}
            />
          </div>
        </CardContent>
      </Card>

      {data?.canManage && (
        <Card>
          <CardHeader>
            <CardTitle>Buy more storage</CardTitle>
            <CardDescription>
              Adds permanently to this timeline's quota, using credits from your own balance.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className={styles.creditsRow}>
              <span className={styles.creditsBalance}>
                <Coins size={14} /> {user?.credits ?? 0} credits
              </span>
              <Link href="/dashboard/billing" className={styles.buyLink}>
                Buy more
              </Link>
            </div>

            {plans.length === 0 ? (
              <p className={styles.emptyText}>No storage plans are available yet.</p>
            ) : (
              <div className={styles.planGrid}>
                {plans.map((plan) => (
                  <div key={plan.id} className={styles.planCard}>
                    <p className={styles.planName}>{plan.name}</p>
                    <p className={styles.planGrant}>+{formatBytes(plan.bytes)}</p>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={purchase.isPending}
                      onClick={() => handlePurchase(plan.id)}
                      className={styles.buyButton}
                    >
                      {purchase.isPending ? <Loader2 size={14} className={styles.spinIcon} /> : null}
                      {plan.priceCredits} credits
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
