"use client";

import { GalleryHorizontalEnd, HardDrive, Lock, Users } from "lucide-react";
import { useAdminStats } from "@/hooks/useAdmin";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import styles from "@/components/admin/stats-cards.module.scss";

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / 1024 ** i).toFixed(1)} ${units[i]}`;
}

export function StatsCards() {
  const { data: stats, isLoading } = useAdminStats();

  if (isLoading || !stats) {
    return (
      <div className={styles.grid}>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className={styles.skeletonTile} />
        ))}
      </div>
    );
  }

  const items = [
    { label: "Users", value: stats.userCount, icon: Users },
    { label: "Timelines", value: stats.timelineCount, icon: GalleryHorizontalEnd },
    { label: "Storage used", value: formatBytes(stats.storageBytes), icon: HardDrive },
    { label: "Locked accounts", value: stats.lockedAccountCount, icon: Lock },
  ];

  return (
    <div className={styles.grid}>
      {items.map(({ label, value, icon: Icon }) => (
        <Card key={label}>
          <CardContent className={styles.cardContent}>
            <span className={styles.iconWrap}>
              <Icon size={18} className={styles.icon} />
            </span>
            <div>
              <p className={styles.value}>{value}</p>
              <p className={styles.label}>{label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
