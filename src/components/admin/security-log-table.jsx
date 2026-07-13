"use client";

import { format } from "date-fns";
import { ShieldAlert } from "lucide-react";
import { useAdminSecurityLog } from "@/hooks/useAdmin";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import styles from "@/components/admin/security-log-table.module.scss";

const SEVERE_ACTIONS = new Set([
  "login_blocked_locked",
  "refresh_token_reuse_detected",
  "change_password_failed",
]);

export function SecurityLogTable() {
  const { data: events, isLoading } = useAdminSecurityLog();

  if (isLoading) return <Skeleton className={styles.skeleton} />;
  if (events?.length === 0) return <p className={styles.emptyState}>No security events yet.</p>;

  return (
    <div className={styles.list}>
      {events?.map((e) => (
        <div key={e.id} className={styles.row}>
          <div className={styles.rowLeft}>
            {SEVERE_ACTIONS.has(e.action) && <ShieldAlert size={16} className={styles.severeIcon} />}
            <div>
              <p className={styles.actionLine}>
                <Badge variant={SEVERE_ACTIONS.has(e.action) ? "destructive" : "secondary"} className={styles.actionBadge}>
                  {e.action.replaceAll("_", " ")}
                </Badge>
                {e.user?.email || "Unknown user"}
              </p>
              <p className={styles.ipText}>{e.ip}</p>
            </div>
          </div>
          <span className={styles.timestamp}>
            {format(new Date(e.createdAt), "MMM d, yyyy HH:mm")}
          </span>
        </div>
      ))}
    </div>
  );
}
