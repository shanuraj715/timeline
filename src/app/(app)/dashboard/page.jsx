"use client";

import { useAuth } from "@/components/providers/auth-provider";
import { useTimelines } from "@/hooks/useTimelines";
import { TimelineCard } from "@/components/dashboard/timeline-card";
import { CreateTimelineDialog } from "@/components/dashboard/create-timeline-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { GalleryHorizontalEnd } from "lucide-react";

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: timelines, isLoading } = useTimelines();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-balance">
            Welcome back{user?.name ? `, ${user.name.split(" ")[0]}` : ""}.
          </h1>
          <p className="mt-1.5 text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
            {timelines?.length
              ? "Your timelines, kept safe."
              : "Create your first timeline to start preserving memories."}
          </p>
        </div>
        <CreateTimelineDialog />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading &&
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[16/10] rounded-(--radius-card)" />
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
    <div className="col-span-full flex flex-col items-center justify-center gap-3 rounded-(--radius-card) border border-dashed border-black/10 dark:border-white/15 py-20 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-(--color-accent-soft) dark:bg-(--color-accent-soft-dark)">
        <GalleryHorizontalEnd className="h-6 w-6 text-(--color-accent)" />
      </span>
      <p className="text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">No timelines yet.</p>
    </div>
  );
}
