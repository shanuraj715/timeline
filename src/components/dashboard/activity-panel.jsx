"use client";

import { formatDistanceToNow } from "date-fns";
import { Heart, ImagePlus, Trash2, UserPlus, Users, Pencil, RotateCcw } from "lucide-react";
import { useActivity } from "@/hooks/useMediaLibrary";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import styles from "@/components/dashboard/activity-panel.module.scss";

const ACTION_META = {
  media_uploaded: { icon: ImagePlus, text: "uploaded a memory" },
  media_updated: { icon: Pencil, text: "edited a memory" },
  media_deleted: { icon: Trash2, text: "moved a memory to trash" },
  media_restored: { icon: RotateCcw, text: "restored a memory" },
  timeline_created: { icon: ImagePlus, text: "created this timeline" },
  timeline_updated: { icon: Pencil, text: "updated timeline settings" },
  member_invited: { icon: UserPlus, text: "invited a new member" },
  member_joined: { icon: Users, text: "joined the timeline" },
  member_removed: { icon: Users, text: "removed a member" },
  member_role_changed: { icon: Users, text: "changed a member's role" },
};

function initials(name = "") {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

export function ActivityPanel({ slug }) {
  const { data: activity, isLoading } = useActivity(slug);

  if (isLoading) {
    return (
      <div className={styles.skeletonList}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className={styles.skeletonRow} />
        ))}
      </div>
    );
  }

  if (activity?.length === 0) {
    return <p className={styles.empty}>No activity yet.</p>;
  }

  return (
    <div className={styles.list}>
      {activity?.map((entry, i) => {
        const meta = ACTION_META[entry.action] || { icon: Heart, text: entry.action };
        const Icon = meta.icon;
        return (
          <div key={entry.id}>
            {i > 0 && <div className={styles.connector} />}
            <div className={styles.row}>
              <Avatar className={styles.avatar}>
                <AvatarFallback className={styles.avatarFallback}>{initials(entry.user?.name || "?")}</AvatarFallback>
              </Avatar>
              <div className={styles.textWrap}>
                <span className={styles.userName}>{entry.user?.name || "Someone"}</span>
                <span className={styles.actionText}>{meta.text}</span>
                <Icon size={14} className={styles.actionIcon} />
              </div>
              <span className={styles.timestamp}>
                {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
