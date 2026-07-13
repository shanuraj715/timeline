"use client";

import { useAuth } from "@/components/providers/auth-provider";
import { useTimelines } from "@/hooks/useTimelines";
import { TimelineCard } from "@/components/dashboard/timeline-card";
import { CreateTimelineDialog } from "@/components/dashboard/create-timeline-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { GalleryHorizontalEnd } from "lucide-react";
import styles from "./page.module.scss";

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: timelines, isLoading } = useTimelines();

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <div>
          <h1 className={styles.title}>
            Welcome back{user?.name ? `, ${user.name.split(" ")[0]}` : ""}.
          </h1>
          <p className={styles.subtitle}>
            {timelines?.length
              ? "Your timelines, kept safe."
              : "Create your first timeline to start preserving memories."}
          </p>
        </div>
        <CreateTimelineDialog />
      </div>

      <div className={styles.grid}>
        {isLoading &&
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className={styles.skeletonCard} />
          ))}

        {!isLoading && timelines?.length === 0 && <EmptyState />}

        {timelines?.map((timeline) => (
          <TimelineCard key={timeline.id} timeline={timeline} />
        ))}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className={styles.emptyState}>
      <span className={styles.emptyIconWrap}>
        <GalleryHorizontalEnd size={24} className={styles.emptyIcon} />
      </span>
      <p className={styles.emptyText}>No timelines yet.</p>
    </div>
  );
}
