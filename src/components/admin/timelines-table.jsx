"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Images, Search, Users } from "lucide-react";
import { useAdminTimelines } from "@/hooks/useAdmin";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import styles from "@/components/admin/timelines-table.module.scss";

export function TimelinesTable() {
  const [q, setQ] = useState("");
  const { data: timelines, isLoading } = useAdminTimelines(q);

  return (
    <div className={styles.wrapper}>
      <div className={styles.searchWrap}>
        <Search size={16} className={styles.searchIcon} />
        <Input placeholder="Search timelines…" value={q} onChange={(e) => setQ(e.target.value)} className={styles.searchInput} />
      </div>

      {isLoading && <Skeleton className={styles.skeleton} />}

      {timelines?.map((t) => (
        <div key={t.id} className={styles.row}>
          <div>
            <p className={styles.title}>{t.title}</p>
            <p className={styles.subtitle}>
              Owned by {t.owner?.name || "unknown"} · Created {format(new Date(t.createdAt), "MMM d, yyyy")}
            </p>
          </div>
          <div className={styles.metaGroup}>
            <span className={styles.metaItem}>
              <Users size={14} /> {t.memberCount}
            </span>
            <span className={styles.metaItem}>
              <Images size={14} /> {t.mediaCount}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
