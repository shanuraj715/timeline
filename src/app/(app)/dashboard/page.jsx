"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/providers/auth-provider";
import { useTimelines } from "@/hooks/useTimelines";
import { TimelineCard } from "@/components/dashboard/timeline-card";
import { CreateTimelineDialog } from "@/components/dashboard/create-timeline-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";
import { GalleryHorizontalEnd, Search, Trash2 } from "lucide-react";
import styles from "./page.module.scss";

const PAGE_SIZE = 24;

export default function DashboardPage() {
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  // Paginated server-side (routes/timelines.js's GET /) so this page costs
  // the same to load whether an account has 5 timelines or 500 — either
  // owned outright, or shared to it by many different people. See
  // timeline-card.jsx's "Shared" badge/"Remove Timeline" for the other half
  // of handling a dashboard with lots of other people's shared timelines on
  // it: the search box below is what makes finding one of many practical.
  const { data, isLoading, isFetching } = useTimelines({ q, page, limit: PAGE_SIZE });
  const timelines = data?.timelines;
  const pageCount = data?.pageCount ?? 1;
  const isSearching = q.trim().length > 0;

  function handleSearchChange(value) {
    setQ(value);
    setPage(1);
  }

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <div>
          <h1 className={styles.title}>
            Welcome back{user?.name ? `, ${user.name.split(" ")[0]}` : ""}.
          </h1>
          <p className={styles.subtitle}>
            {isLoading
              ? " "
              : data?.total
                ? `${data.total} timeline${data.total === 1 ? "" : "s"}, kept safe.`
                : "Create your first timeline to start preserving memories."}
          </p>
        </div>
        <div className={styles.headerActions}>
          <Button variant="outline" asChild>
            <Link href="/dashboard/trash">
              <Trash2 size={16} /> Trash
            </Link>
          </Button>
          <CreateTimelineDialog />
        </div>
      </div>

      {(isSearching || (data?.total ?? 0) > PAGE_SIZE) && (
        <Input
          icon={<Search size={16} />}
          value={q}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search your timelines…"
          className={styles.searchInput}
        />
      )}

      <div className={styles.grid}>
        {isLoading &&
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className={styles.skeletonCard} />
          ))}

        {!isLoading && timelines?.length === 0 && <EmptyState isSearching={isSearching} query={q} />}

        {timelines?.map((timeline) => (
          <TimelineCard key={timeline.id} timeline={timeline} />
        ))}
      </div>

      <Pagination
        page={page}
        pageCount={pageCount}
        onPageChange={setPage}
        isLoading={isFetching}
        className={styles.pagination}
      />
    </div>
  );
}

function EmptyState({ isSearching, query }) {
  return (
    <div className={styles.emptyState}>
      <span className={styles.emptyIconWrap}>
        <GalleryHorizontalEnd size={24} className={styles.emptyIcon} />
      </span>
      <p className={styles.emptyText}>
        {isSearching ? `No timelines match "${query}".` : "No timelines yet."}
      </p>
    </div>
  );
}
