"use client";

import { useState } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import { Loader2, Lock, Search, ShieldCheck, ShieldOff } from "lucide-react";
import { useAdminUsers, useAdminUserAction } from "@/hooks/useAdmin";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import styles from "@/components/admin/users-table.module.scss";

function initials(name = "") {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

export function UsersTable() {
  const [q, setQ] = useState("");
  const { data: users, isLoading } = useAdminUsers(q);
  const action = useAdminUserAction();

  async function run(id, actionName) {
    try {
      await action.mutateAsync({ id, action: actionName });
      toast.success("Updated");
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.searchWrap}>
        <Search size={16} className={styles.searchIcon} />
        <Input placeholder="Search users…" value={q} onChange={(e) => setQ(e.target.value)} className={styles.searchInput} />
      </div>

      {isLoading && <Skeleton className={styles.skeleton} />}

      {users?.map((u) => (
        <div key={u.id} className={styles.row}>
          <div className={styles.rowLeft}>
            <Avatar>
              <AvatarFallback>{initials(u.name)}</AvatarFallback>
            </Avatar>
            <div>
              <p className={styles.nameLine}>
                {u.name}
                {u.role === "superadmin" && <Badge>Superadmin</Badge>}
                {u.isLocked && <Badge variant="destructive">Locked</Badge>}
              </p>
              <p className={styles.subtitle}>
                {u.email} · Joined {format(new Date(u.createdAt), "MMM d, yyyy")}
              </p>
            </div>
          </div>
          <div className={styles.actions}>
            {u.isLocked && (
              <Button size="sm" variant="secondary" onClick={() => run(u.id, "unlock")} disabled={action.isPending}>
                {action.isPending ? <Loader2 size={14} className={styles.spinIcon} /> : <Lock size={14} />}
                Unlock
              </Button>
            )}
            {u.role === "superadmin" ? (
              <Button size="sm" variant="ghost" onClick={() => run(u.id, "demote")} disabled={action.isPending}>
                <ShieldOff size={14} /> Demote
              </Button>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => run(u.id, "promote")} disabled={action.isPending}>
                <ShieldCheck size={14} /> Promote
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
