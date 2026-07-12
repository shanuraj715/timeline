"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useTimeline } from "@/hooks/useTimelines";
import { permissions } from "@/lib/rbac/permissions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { TimelineSettingsForm } from "@/components/dashboard/timeline-settings-form";
import { MembersPanel } from "@/components/dashboard/members-panel";
import { MediaLibraryPanel } from "@/components/dashboard/media-library-panel";
import { TrashPanel } from "@/components/dashboard/trash-panel";
import { ActivityPanel } from "@/components/dashboard/activity-panel";

export default function ManageTimelinePage({ params }) {
  const { slug } = use(params);
  const { data: timeline, isLoading } = useTimeline(slug);

  if (isLoading || !timeline) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-6 h-64 rounded-(--radius-card)" />
      </div>
    );
  }

  const canUpload = permissions.uploadMedia(timeline.role);
  const canViewActivity = permissions.viewActivityLog(timeline.role);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href={`/timeline/${slug}`}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark) hover:text-(--color-ink) dark:hover:text-(--color-ink-dark)"
      >
        <ArrowLeft className="h-4 w-4" /> Back to timeline
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight text-balance">{timeline.title}</h1>
      <p className="mt-1 text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">Manage settings, media, and members.</p>

      <Tabs defaultValue="general" className="mt-6">
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="library">Library</TabsTrigger>
          <TabsTrigger value="trash">Trash</TabsTrigger>
          {canViewActivity && <TabsTrigger value="activity">Activity</TabsTrigger>}
        </TabsList>
        <TabsContent value="general">
          <TimelineSettingsForm timeline={timeline} actorRole={timeline.role} />
        </TabsContent>
        <TabsContent value="members">
          <MembersPanel slug={slug} actorRole={timeline.role} />
        </TabsContent>
        <TabsContent value="library">
          <MediaLibraryPanel slug={slug} canUpload={canUpload} />
        </TabsContent>
        <TabsContent value="trash">
          <TrashPanel slug={slug} canRestore={canUpload} />
        </TabsContent>
        {canViewActivity && (
          <TabsContent value="activity">
            <ActivityPanel slug={slug} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
