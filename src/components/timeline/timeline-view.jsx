"use client";

import { useEffect, useMemo, useState } from "react";
import { GalleryHorizontalEnd, Search } from "lucide-react";
import { HorizontalTimeline } from "@/components/timeline/horizontal-timeline";
import { UploadZone } from "@/components/upload/upload-zone";
import { MediaViewer } from "@/components/viewer/media-viewer";
import { SearchPalette } from "@/components/search/search-palette";
import { Button } from "@/components/ui/button";
import { permissions } from "@/lib/rbac/permissions";
import { useDays } from "@/hooks/useDays";

export function TimelineView({ slug, role }) {
  const [openDayKey, setOpenDayKey] = useState(null);
  const [openMediaId, setOpenMediaId] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const canUpload = permissions.uploadMedia(role);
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
      <div className="h-[calc(100vh-4rem)]">
        {isEmpty ? (
          <EmptyState canUpload={canUpload} />
        ) : (
          <HorizontalTimeline slug={slug} onOpenDay={openDay} />
        )}
      </div>

      <Button
        variant="glass"
        size="sm"
        onClick={() => setSearchOpen(true)}
        className="absolute right-6 top-6 z-20 gap-2 text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)"
      >
        <Search className="h-4 w-4" />
        <span className="hidden sm:inline">Search</span>
        <kbd className="hidden rounded border border-black/10 bg-black/5 px-1.5 py-0.5 text-[10px] font-medium dark:border-white/15 dark:bg-white/10 sm:inline">
          ⌘K
        </kbd>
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
          onClose={() => setOpenDayKey(null)}
        />
      )}
    </UploadZone>
  );
}

function EmptyState({ canUpload }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-(--color-accent-soft) dark:bg-(--color-accent-soft-dark)">
        <GalleryHorizontalEnd className="h-7 w-7 text-(--color-accent)" />
      </span>
      <p className="text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
        {canUpload
          ? "No memories yet — drag photos and videos in, or use the + button."
          : "No memories have been added to this timeline yet."}
      </p>
    </div>
  );
}
