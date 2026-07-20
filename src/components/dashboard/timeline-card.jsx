"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { ExternalLink, Images, Copy, Settings, Trash2, LogOut, Users } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useDeleteTimeline, useLeaveTimeline } from "@/hooks/useTimelines";
import { roleAtLeast } from "@/lib/rbac/permissions";
import { Badge } from "@/components/ui/badge";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import styles from "@/components/dashboard/timeline-card.module.scss";

const GRADIENTS = [
  "linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)",
  "linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)",
  "linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)",
  "linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)",
  "linear-gradient(135deg, #f6d365 0%, #fda085 100%)",
  "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)",
];

function gradientFor(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return GRADIENTS[hash % GRADIENTS.length];
}

export function TimelineCard({ timeline }) {
  const router = useRouter();
  const { user } = useAuth();
  const deleteTimeline = useDeleteTimeline(timeline.slug);
  const leaveTimeline = useLeaveTimeline();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  // "editor" and up (not just owner/admin) — an editor can already buy
  // extra storage and unlock themes on the manage page itself (see
  // permissions.manageTimelineStorage/changeTimelineTheme), so they need a
  // way to reach it too, not just the read-only tabs those permission
  // checks alone would otherwise leave undiscoverable.
  const canManage = roleAtLeast(timeline.role, "editor");
  const canDelete = timeline.role === "owner";
  // Anyone who isn't the owner is here because someone else shared it with
  // them — "Remove Timeline" below is that account's own membership, not
  // the timeline itself, so it's available to any shared role (viewer,
  // editor, admin), not gated the way canManage/canDelete are.
  const isShared = timeline.role !== "owner";

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/timeline/${timeline.slug}`);
      toast.success("Copied");
    } catch {
      toast.error("Couldn't copy link");
    }
  }

  async function handleDelete() {
    try {
      await deleteTimeline.mutateAsync();
      toast.success("Timeline deleted");
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleRemove() {
    try {
      await leaveTimeline.mutateAsync({ slug: timeline.slug, userId: user.id });
      toast.success("Removed from your dashboard");
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
          className={styles.card}
        >
          <Link href={`/timeline/${timeline.slug}`} className={styles.coverLink}>
            <div
              className={styles.cover}
              style={
                timeline.coverMedia?.thumbnailUrl
                  ? undefined
                  : { background: gradientFor(timeline.id) }
              }
            >
              {timeline.coverMedia?.thumbnailUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={timeline.coverMedia.thumbnailUrl}
                  alt=""
                  className={styles.coverImage}
                />
              )}
              {isShared && (
                <Badge variant="secondary" className={styles.sharedBadge}>
                  Shared
                </Badge>
              )}
              <div className={styles.overlay} />
              <div className={styles.info}>
                <div>
                  <h3 className={styles.title}>
                    {timeline.title}
                  </h3>
                  <p className={styles.subtitle}>
                    <Images size={12} /> {timeline.mediaCount} memories
                  </p>
                </div>
              </div>
            </div>
          </Link>
          <div className={styles.footer}>
            <Badge variant="secondary" className={styles.roleBadge}>
              <Users size={12} /> {timeline.role}
            </Badge>
            {canManage && (
              <Link
                href={`/dashboard/timelines/${timeline.slug}`}
                className={styles.manageLink}
              >
                <Settings size={14} /> Manage
              </Link>
            )}
          </div>
        </motion.div>
      </ContextMenuTrigger>

      <ContextMenuContent>
        {isShared && timeline.owner && (
          <>
            <ContextMenuLabel className={styles.ownerLabel}>
              <span className={styles.ownerLabelHeading}>Shared by</span>
              <span className={styles.ownerName}>{timeline.owner.name}</span>
              <span className={styles.ownerEmail}>{timeline.owner.email}</span>
            </ContextMenuLabel>
            <ContextMenuSeparator />
          </>
        )}
        <ContextMenuItem onSelect={() => router.push(`/timeline/${timeline.slug}`)}>
          <ExternalLink size={14} /> Open timeline
        </ContextMenuItem>
        {canManage && (
          <ContextMenuItem onSelect={() => router.push(`/dashboard/timelines/${timeline.slug}`)}>
            <Settings size={14} /> Manage
          </ContextMenuItem>
        )}
        <ContextMenuItem onSelect={handleCopyLink}>
          <Copy size={14} /> Copy link
        </ContextMenuItem>
        {canDelete && (
          <>
            <ContextMenuSeparator />
            <ContextMenuItem destructive onSelect={() => setDeleteOpen(true)}>
              <Trash2 size={14} /> Delete timeline
            </ContextMenuItem>
          </>
        )}
        {isShared && (
          <>
            <ContextMenuSeparator />
            <ContextMenuItem destructive onSelect={() => setRemoveOpen(true)}>
              <LogOut size={14} /> Remove Timeline
            </ContextMenuItem>
          </>
        )}
      </ContextMenuContent>

      {canDelete && (
        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete &quot;{timeline.title}&quot;?</AlertDialogTitle>
              <AlertDialogDescription>
                All members will lose access immediately. This can be restored within 30 days.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {isShared && (
        <AlertDialog open={removeOpen} onOpenChange={setRemoveOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove &quot;{timeline.title}&quot;?</AlertDialogTitle>
              <AlertDialogDescription>
                This only removes it from your own dashboard — it stays intact for everyone else. You&apos;ll
                need a new invite from {timeline.owner?.name || "the owner"} to see it again.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleRemove}>Remove</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </ContextMenu>
  );
}
