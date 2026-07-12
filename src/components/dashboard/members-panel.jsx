"use client";

import { toast } from "sonner";
import { Clock, Loader2, X } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import {
  useMembers,
  useUpdateMemberRole,
  useRemoveMember,
  useInvitations,
  useRevokeInvitation,
} from "@/hooks/useMembers";
import { InviteDialog } from "@/components/dashboard/invite-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

function initials(name = "") {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

export function MembersPanel({ slug, actorRole }) {
  const { user } = useAuth();
  const { data: members, isLoading } = useMembers(slug);
  const { data: invitations } = useInvitations(slug);
  const updateRole = useUpdateMemberRole(slug);
  const removeMember = useRemoveMember(slug);
  const revokeInvitation = useRevokeInvitation(slug);
  const canManage = actorRole === "owner" || actorRole === "admin";

  async function handleRoleChange(userId, role) {
    try {
      await updateRole.mutateAsync({ userId, role });
      toast.success("Role updated");
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleRemove(userId) {
    try {
      await removeMember.mutateAsync(userId);
      toast.success("Member removed");
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleRevoke(id) {
    try {
      await revokeInvitation.mutateAsync(id);
      toast.success("Invitation revoked");
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {canManage && (
        <div className="flex justify-end">
          <InviteDialog slug={slug} />
        </div>
      )}

      <div className="flex flex-col gap-1">
        {isLoading && <Skeleton className="h-16 rounded-xl" />}
        {members?.map((m) => (
          <div
            key={m.userId}
            className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-black/3 dark:hover:bg-white/5"
          >
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarFallback>{initials(m.name)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">
                  {m.name} {m.userId === user?.id && <span className="text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">(you)</span>}
                </p>
                <p className="text-xs text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">{m.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {canManage && m.role !== "owner" ? (
                <Select value={m.role} onValueChange={(role) => handleRoleChange(m.userId, role)}>
                  <SelectTrigger className="h-8 w-28 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="viewer">Viewer</SelectItem>
                    <SelectItem value="editor">Editor</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Badge variant="secondary" className="capitalize">
                  {m.role}
                </Badge>
              )}

              {canManage && m.role !== "owner" && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon-sm">
                      <X className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Remove {m.name}?</AlertDialogTitle>
                      <AlertDialogDescription>
                        They'll lose access to this timeline immediately.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleRemove(m.userId)}>Remove</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </div>
        ))}
      </div>

      {canManage && invitations?.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">Pending invitations</p>
          <div className="flex flex-col gap-1">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-black/3 dark:hover:bg-white/5"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/5 dark:bg-white/10">
                    <Clock className="h-4 w-4 text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)" />
                  </span>
                  <div>
                    <p className="text-sm font-medium">{inv.email}</p>
                    <p className="text-xs text-(--color-ink-muted) dark:text-(--color-ink-muted-dark) capitalize">Invited as {inv.role}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRevoke(inv.id)}
                  disabled={revokeInvitation.isPending}
                >
                  {revokeInvitation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Revoke"}
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
