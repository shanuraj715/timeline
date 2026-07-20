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
import { ViewersPanel } from "@/components/dashboard/viewers-panel";
import { MediaLibraryPanel } from "@/components/dashboard/media-library-panel";
import { TrashPanel } from "@/components/dashboard/trash-panel";
import { ActivityPanel } from "@/components/dashboard/activity-panel";
import { ThemePanel } from "@/components/dashboard/theme-panel";
import { StoragePanel } from "@/components/dashboard/storage-panel";
import styles from "./page.module.scss";

export default function ManageTimelinePage({ params }) {
  const { slug } = use(params);
  const { data: timeline, isLoading } = useTimeline(slug);

  if (isLoading || !timeline) {
    return (
      <div className={styles.loadingWrap}>
        <Skeleton className={styles.skeletonTitle} />
        <Skeleton className={styles.skeletonBody} />
      </div>
    );
  }

  const canUpload = permissions.uploadMedia(timeline.role);
  const canViewActivity = permissions.viewActivityLog(timeline.role);
  const canChangeTheme = permissions.changeTimelineTheme(timeline.role);
  const canViewViewers = permissions.viewViewerAnalytics(timeline.role);

  return (
    <div className={styles.container}>
      <Link href={`/timeline/${slug}`} className={styles.backLink}>
        <ArrowLeft size={16} /> Back to timeline
      </Link>
      <h1 className={styles.title}>{timeline.title}</h1>
      <p className={styles.subtitle}>Manage settings, media, and members.</p>

      <Tabs defaultValue="general" className={styles.tabs}>
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="library">Library</TabsTrigger>
          <TabsTrigger value="theme">Theme</TabsTrigger>
          <TabsTrigger value="storage">Storage</TabsTrigger>
          <TabsTrigger value="trash">Trash</TabsTrigger>
          {canViewActivity && <TabsTrigger value="activity">Activity</TabsTrigger>}
          {canViewViewers && <TabsTrigger value="viewers">Viewers</TabsTrigger>}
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
        <TabsContent value="theme">
          <ThemePanel slug={slug} canChangeTheme={canChangeTheme} />
        </TabsContent>
        <TabsContent value="storage">
          <StoragePanel slug={slug} />
        </TabsContent>
        <TabsContent value="trash">
          <TrashPanel slug={slug} canRestore={canUpload} />
        </TabsContent>
        {canViewActivity && (
          <TabsContent value="activity">
            <ActivityPanel slug={slug} />
          </TabsContent>
        )}
        {canViewViewers && (
          <TabsContent value="viewers">
            <ViewersPanel slug={slug} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
