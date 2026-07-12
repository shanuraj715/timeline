"use client";

import { formatDistanceToNow } from "date-fns";
import { Heart, ImagePlus, Trash2, UserPlus, Users, Pencil, RotateCcw } from "lucide-react";
import { useActivity } from "@/hooks/useMediaLibrary";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";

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
      <div className="flex flex-col gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 rounded-xl" />
        ))}
      </div>
    );
  }

  if (activity?.length === 0) {
    return <p className="py-12 text-center text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">No activity yet.</p>;
  }

  return (
    <div className="flex flex-col">
      {activity?.map((entry, i) => {
        const meta = ACTION_META[entry.action] || { icon: Heart, text: entry.action };
        const Icon = meta.icon;
        return (
          <div key={entry.id}>
            {i > 0 && <div className="ml-4 h-3 w-px bg-black/8 dark:bg-white/10" />}
            <div className="flex items-center gap-3 py-1.5">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="text-[10px]">{initials(entry.user?.name || "?")}</AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-1 items-center gap-1.5 text-sm">
                <span className="font-medium">{entry.user?.name || "Someone"}</span>
                <span className="text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">{meta.text}</span>
                <Icon className="h-3.5 w-3.5 text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)" />
              </div>
              <span className="shrink-0 text-xs text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
                {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
