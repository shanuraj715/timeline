"use client";

import { useEffect, useMemo, useState } from "react";
import { GalleryHorizontalEnd, Search } from "lucide-react";
import { HorizontalTimeline } from "@/components/timeline/horizontal-timeline";
import { VerticalTimeline } from "@/components/timeline/vertical-timeline";
import { UploadZone } from "@/components/upload/upload-zone";
import { MediaViewer } from "@/components/viewer/media-viewer";
import { SearchPalette } from "@/components/search/search-palette";
import { Button } from "@/components/ui/button";
import { permissions } from "@/lib/rbac/permissions";
import { useDays } from "@/hooks/useDays";
import { useIsMobile } from "@/hooks/useIsMobile";
import styles from "@/components/timeline/timeline-view.module.scss";

export function TimelineView({ slug, role, themeState }) {
  const [openDayKey, setOpenDayKey] = useState(null);
  const [openMediaId, setOpenMediaId] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const canUpload = permissions.uploadMedia(role);
  const isMobile = useIsMobile();
  const { data, isLoading } = useDays(slug);
  const days = useMemo(() => data?.pages.flatMap((p) => p.days) ?? [], [data]);
  const isEmpty = !isLoading && days.length === 0;

  useEffect(() => {
    function onKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function openDay(dayKey) {
    setOpenMediaId(null);
    setOpenDayKey(dayKey);
  }

  function openSearchResult(item) {
    setSearchOpen(false);
    setOpenMediaId(item.id);
    setOpenDayKey(item.dayKey);
  }

  return (
    <UploadZone slug={slug} canUpload={canUpload}>
      <div className={styles.timelineWrap}>
        {isEmpty ? (
          <EmptyState canUpload={canUpload} />
        ) : isMobile ? (
          <VerticalTimeline slug={slug} role={role} onOpenDay={openDay} />
        ) : (
          <HorizontalTimeline slug={slug} role={role} onOpenDay={openDay} />
        )}
      </div>

      <Button variant="glass" size="sm" onClick={() => setSearchOpen(true)} className={styles.searchButton}>
        <Search size={16} />
        <span className={styles.searchLabel}>Search</span>
        <kbd className={styles.kbd}>⌘K</kbd>
      </Button>

      <SearchPalette
        slug={slug}
        open={searchOpen}
        onOpenChange={setSearchOpen}
        onSelectResult={openSearchResult}
      />

      {openDayKey && (
        <MediaViewer
          slug={slug}
          days={days}
          initialDayKey={openDayKey}
          initialMediaId={openMediaId}
          role={role}
          themeState={themeState}
          onClose={() => setOpenDayKey(null)}
        />
      )}
    </UploadZone>
  );
}

function EmptyState({ canUpload }) {
  return (
    <div className={styles.emptyState}>
      <span className={styles.emptyIconWrap}>
        <GalleryHorizontalEnd size={28} className={styles.emptyIcon} />
      </span>
      <p className={styles.emptyText}>
        {canUpload
          ? "No memories yet — use the + button to add photos and videos."
          : "No memories have been added to this timeline yet."}
      </p>
    </div>
  );
}
