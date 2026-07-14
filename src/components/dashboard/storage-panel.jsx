"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Coins, HardDrive, Loader2, Minus, Plus } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useTimelineStorage, usePurchaseStorage } from "@/hooks/useStorage";
import { useCreditConfirm } from "@/hooks/useCreditConfirm";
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
  const { confirmSpend, dialog: creditConfirmDialog } = useCreditConfirm();
  const [units, setUnits] = useState(1);

  async function handlePurchase() {
    const unitBytes = data.unitBytes;
    const bytes = units * unitBytes;
    const cost = units * data.unitPriceCredits;

    const ok = await confirmSpend({
      cost,
      description: `Add ${formatBytes(bytes)} of storage to this timeline, permanently, for ${cost} credits.`,
    });
    if (!ok) return;

    try {
      await purchase.mutateAsync(bytes);
      await refreshUser();
      toast.success(`Added ${formatBytes(bytes)} of storage`);
      setUnits(1);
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
  const unitBytes = data?.unitBytes ?? 0;
  const unitPriceCredits = data?.unitPriceCredits ?? 0;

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

      {data?.canManage && unitBytes > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Buy more storage</CardTitle>
            <CardDescription>
              Sold in blocks of {formatBytes(unitBytes)} for {unitPriceCredits} credits each — adds permanently to
              this timeline's quota, using credits from your own balance.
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

            <div className={styles.stepperRow}>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setUnits((u) => Math.max(1, u - 1))}
                disabled={units <= 1}
                aria-label="Fewer blocks"
              >
                <Minus size={14} />
              </Button>
              <div className={styles.stepperValue}>
                <span className={styles.stepperAmount}>{formatBytes(units * unitBytes)}</span>
                <span className={styles.stepperCost}>{units * unitPriceCredits} credits</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setUnits((u) => u + 1)}
                aria-label="More blocks"
              >
                <Plus size={14} />
              </Button>
            </div>

            <Button onClick={handlePurchase} disabled={purchase.isPending} className={styles.buyButton}>
              {purchase.isPending ? <Loader2 size={14} className={styles.spinIcon} /> : null}
              Buy {formatBytes(units * unitBytes)}
            </Button>
          </CardContent>
        </Card>
      )}
      {creditConfirmDialog}
    </div>
  );
}
