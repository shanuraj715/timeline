"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Images, Search, Users } from "lucide-react";
import { useAdminTimelines } from "@/hooks/useAdmin";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export function TimelinesTable() {
  const [q, setQ] = useState("");
  const { data: timelines, isLoading } = useAdminTimelines(q);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative max-w-xs">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)" />
        <Input placeholder="Search timelines…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
      </div>

      {isLoading && <Skeleton className="h-64 rounded-(--radius-card)" />}

      {timelines?.map((t) => (
        <div key={t.id} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-black/3 dark:hover:bg-white/5">
          <div>
            <p className="text-sm font-medium">{t.title}</p>
            <p className="text-xs text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
              Owned by {t.owner?.name || "unknown"} · Created {format(new Date(t.createdAt), "MMM d, yyyy")}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> {t.memberCount}
            </span>
            <span className="flex items-center gap-1">
              <Images className="h-3.5 w-3.5" /> {t.mediaCount}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
