"use client";

import { format } from "date-fns";
import { ShieldAlert } from "lucide-react";
import { useAdminSecurityLog } from "@/hooks/useAdmin";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

const SEVERE_ACTIONS = new Set([
  "login_blocked_locked",
  "refresh_token_reuse_detected",
  "change_password_failed",
]);

export function SecurityLogTable() {
  const { data: events, isLoading } = useAdminSecurityLog();

  if (isLoading) return <Skeleton className="h-64 rounded-(--radius-card)" />;
  if (events?.length === 0) return <p className="py-12 text-center text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">No security events yet.</p>;

  return (
    <div className="flex flex-col gap-1">
      {events?.map((e) => (
        <div key={e.id} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-black/3 dark:hover:bg-white/5">
          <div className="flex items-center gap-3">
            {SEVERE_ACTIONS.has(e.action) && <ShieldAlert className="h-4 w-4 shrink-0 text-(--color-danger)" />}
            <div>
              <p className="text-sm">
                <Badge variant={SEVERE_ACTIONS.has(e.action) ? "destructive" : "secondary"} className="mr-2">
                  {e.action.replaceAll("_", " ")}
                </Badge>
                {e.user?.email || "Unknown user"}
              </p>
              <p className="text-xs text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">{e.ip}</p>
            </div>
          </div>
          <span className="shrink-0 text-xs text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
            {format(new Date(e.createdAt), "MMM d, yyyy HH:mm")}
          </span>
        </div>
      ))}
    </div>
  );
}
