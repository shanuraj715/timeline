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
    <div className="flex flex-col gap-4">
      <div className="relative max-w-xs">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)" />
        <Input placeholder="Search users…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
      </div>

      {isLoading && <Skeleton className="h-64 rounded-(--radius-card)" />}

      {users?.map((u) => (
        <div key={u.id} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-black/3 dark:hover:bg-white/5">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback>{initials(u.name)}</AvatarFallback>
            </Avatar>
            <div>
              <p className="flex items-center gap-2 text-sm font-medium">
                {u.name}
                {u.role === "superadmin" && <Badge>Superadmin</Badge>}
                {u.isLocked && <Badge variant="destructive">Locked</Badge>}
              </p>
              <p className="text-xs text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
                {u.email} · Joined {format(new Date(u.createdAt), "MMM d, yyyy")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {u.isLocked && (
              <Button size="sm" variant="secondary" onClick={() => run(u.id, "unlock")} disabled={action.isPending}>
                {action.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Lock className="h-3.5 w-3.5" />}
                Unlock
              </Button>
            )}
            {u.role === "superadmin" ? (
              <Button size="sm" variant="ghost" onClick={() => run(u.id, "demote")} disabled={action.isPending}>
                <ShieldOff className="h-3.5 w-3.5" /> Demote
              </Button>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => run(u.id, "promote")} disabled={action.isPending}>
                <ShieldCheck className="h-3.5 w-3.5" /> Promote
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
