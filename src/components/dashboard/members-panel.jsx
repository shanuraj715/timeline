"use client";

import { toast } from "sonner";
import { Clock, Crown, Loader2, X } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import {
  useMembers,
  useUpdateMemberRole,
  useRemoveMember,
  useInvitations,
  useRevokeInvitation,
  useTransferOwnership,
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
import styles from "@/components/dashboard/members-panel.module.scss";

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
  const transferOwnership = useTransferOwnership(slug);
  const canManage = actorRole === "owner" || actorRole === "admin";
  const canTransferOwnership = actorRole === "owner";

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

  async function handleTransferOwnership(userId) {
    try {
      await transferOwnership.mutateAsync(userId);
      toast.success("Ownership transferred");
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
    <div className={styles.wrapper}>
      {canManage && (
        <div className={styles.inviteRow}>
          <InviteDialog slug={slug} />
        </div>
      )}

      <div className={styles.memberList}>
        {isLoading && <Skeleton className={styles.skeletonRow} />}
        {members?.map((m) => (
          <div
            key={m.userId}
            className={styles.memberRow}
          >
            <div className={styles.memberInfo}>
              <Avatar>
                <AvatarFallback>{initials(m.name)}</AvatarFallback>
              </Avatar>
              <div>
                <p className={styles.memberName}>
                  {m.name} {m.userId === user?.id && <span className={styles.youTag}>(you)</span>}
                </p>
                <p className={styles.memberEmail}>{m.email}</p>
              </div>
            </div>

            <div className={styles.memberActions}>
              {canManage && m.role !== "owner" ? (
                <Select value={m.role} onValueChange={(role) => handleRoleChange(m.userId, role)}>
                  <SelectTrigger className={styles.roleSelect}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="viewer">Viewer</SelectItem>
                    <SelectItem value="editor">Editor</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Badge variant="secondary" className={styles.roleBadge}>
                  {m.role}
                </Badge>
              )}

              {canTransferOwnership && m.role !== "owner" && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon-sm" className={styles.transferButton} title="Make owner">
                      <Crown size={16} />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Make {m.name} the owner of this timeline?</AlertDialogTitle>
                      <AlertDialogDescription>You'll become an admin.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleTransferOwnership(m.userId)}>
                        Make owner
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}

              {canManage && m.role !== "owner" && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon-sm">
                      <X size={16} />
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
          <p className={styles.pendingHeading}>Pending invitations</p>
          <div className={styles.memberList}>
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className={styles.memberRow}
              >
                <div className={styles.memberInfo}>
                  <span className={styles.clockAvatar}>
                    <Clock size={16} className={styles.clockIcon} />
                  </span>
                  <div>
                    <p className={styles.memberName}>{inv.email}</p>
                    <p className={styles.invitedAs}>Invited as {inv.role}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRevoke(inv.id)}
                  disabled={revokeInvitation.isPending}
                >
                  {revokeInvitation.isPending ? <Loader2 size={16} className={styles.spinIcon} /> : "Revoke"}
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
