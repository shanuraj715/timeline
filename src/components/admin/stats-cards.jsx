"use client";

import { GalleryHorizontalEnd, HardDrive, Lock, Users } from "lucide-react";
import { useAdminStats } from "@/hooks/useAdmin";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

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
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-(--radius-card)" />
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
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {items.map(({ label, value, icon: Icon }) => (
        <Card key={label}>
          <CardContent className="flex items-center gap-3 p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--color-accent-soft) dark:bg-(--color-accent-soft-dark)">
              <Icon className="h-4.5 w-4.5 text-(--color-accent)" />
            </span>
            <div>
              <p className="text-lg font-semibold tabular-nums">{value}</p>
              <p className="text-xs text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">{label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
