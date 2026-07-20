"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { format } from "date-fns";
import { Copy, Loader2, Trash2 } from "lucide-react";
import { useUpdateTimeline, useDeleteTimeline } from "@/hooks/useTimelines";
import { usePlatformSettings } from "@/hooks/useSettings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import styles from "@/components/dashboard/timeline-settings-form.module.scss";

export function TimelineSettingsForm({ timeline, actorRole }) {
  const router = useRouter();
  const [title, setTitle] = useState(timeline.title);
  const [description, setDescription] = useState(timeline.description || "");
  const [allowMemberUploads, setAllowMemberUploads] = useState(
    timeline.settings?.allowMemberUploads ?? true
  );
  const [defaultRole, setDefaultRole] = useState(timeline.settings?.defaultRole ?? "viewer");
  const [visibility, setVisibility] = useState(timeline.visibility ?? "shared");
  const [guestViewEnabled, setGuestViewEnabled] = useState(timeline.settings?.guestViewEnabled ?? false);
  const updateTimeline = useUpdateTimeline(timeline.slug);
  const deleteTimeline = useDeleteTimeline(timeline.slug);
  const { data: platformSettings } = usePlatformSettings();
  const canEdit = actorRole === "owner" || actorRole === "admin";
  const canDelete = actorRole === "owner";
  // Guest viewing only ever means anything for a Public timeline, and only
  // when the admin's own site-wide switch (Settings → Guest viewing) is on
  // — matches routes/timelines.js's resolveTimelineViewAccess exactly, so
  // this toggle is never shown enabled without actually being able to work.
  const guestViewAvailable = visibility === "public" && Boolean(platformSettings?.allowGuestViewing);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await updateTimeline.mutateAsync({
        title,
        description,
        visibility,
        settings: { allowMemberUploads, defaultRole, guestViewEnabled: guestViewAvailable && guestViewEnabled },
      });
      toast.success("Timeline updated");
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleCopyUrl() {
    try {
      const url = `${window.location.origin}/timeline/${timeline.slug}`;
      await navigator.clipboard.writeText(url);
      toast.success("Copied");
    } catch {
      toast.error("Couldn't copy link");
    }
  }

  async function handleDelete() {
    try {
      await deleteTimeline.mutateAsync();
      toast.success("Timeline deleted");
      router.push("/dashboard");
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className={styles.wrapper}>
      <Card>
        <CardHeader>
          <CardTitle>General</CardTitle>
          <CardDescription>Basic details anyone with access will see.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.field}>
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={title}
                disabled={!canEdit}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                disabled={!canEdit}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <Label htmlFor="visibility">Visibility</Label>
              <Select value={visibility} onValueChange={setVisibility} disabled={!canEdit}>
                <SelectTrigger id="visibility">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="private">Private — only you</SelectItem>
                  <SelectItem value="shared">Shared — only invited members</SelectItem>
                  <SelectItem value="public">Public — anyone with the link</SelectItem>
                </SelectContent>
              </Select>
              <p className={styles.fieldDesc}>
                {visibility === "private" && "Only you can open this timeline — invited members lose access while it's Private."}
                {visibility === "shared" && "Only people you've invited (below) can open this timeline."}
                {visibility === "public" && "Anyone with the link can view this timeline read-only, without needing an invite."}
              </p>
            </div>
            {visibility === "public" && (
              <label className={styles.toggleRow}>
                <div>
                  <p className={styles.toggleTitle}>Allow viewing without logging in</p>
                  <p className={styles.toggleDesc}>
                    {platformSettings?.allowGuestViewing
                      ? "Off by default — while off, visitors with the link still need an account (any account) to view it."
                      : "Disabled site-wide by the site admin — visitors always need to log in, even with this on."}
                  </p>
                </div>
                <Switch
                  checked={guestViewEnabled}
                  onCheckedChange={setGuestViewEnabled}
                  disabled={!canEdit || !platformSettings?.allowGuestViewing}
                />
              </label>
            )}
            <div className={styles.fieldRow}>
              <div className={styles.field}>
                <Label htmlFor="default-role">Default role for new invitees</Label>
                <Select value={defaultRole} onValueChange={setDefaultRole} disabled={!canEdit}>
                  <SelectTrigger id="default-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="viewer">Viewer</SelectItem>
                    <SelectItem value="editor">Editor</SelectItem>
                  </SelectContent>
                </Select>
                <p className={styles.fieldDesc}>
                  New people you invite default to this role unless you pick one explicitly when
                  inviting.
                </p>
              </div>
              <div className={styles.field}>
                <Label>Timeline URL</Label>
                <div className={styles.urlRow}>
                  <code className={styles.urlValue}>/timeline/{timeline.slug}</code>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={handleCopyUrl}
                    aria-label="Copy timeline URL"
                  >
                    <Copy size={14} />
                  </Button>
                </div>
              </div>
            </div>
            <div className={styles.field}>
              <Label>Created</Label>
              <p className={styles.readOnlyValue}>
                {format(new Date(timeline.createdAt), "MMMM d, yyyy")}
              </p>
            </div>
            <label className={styles.toggleRow}>
              <div>
                <p className={styles.toggleTitle}>Allow editors to upload</p>
                <p className={styles.toggleDesc}>
                  Editors can add new memories; viewers can never upload.
                </p>
              </div>
              <Switch
                checked={allowMemberUploads}
                onCheckedChange={setAllowMemberUploads}
                disabled={!canEdit}
              />
            </label>
            {canEdit && (
              <Button type="submit" disabled={updateTimeline.isPending} className={styles.submitButton}>
                {updateTimeline.isPending && <Loader2 size={16} className={styles.spinIcon} />}
                Save changes
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      {canDelete && (
        <Card className={styles.dangerCard}>
          <CardHeader>
            <CardTitle className={styles.dangerTitle}>Danger zone</CardTitle>
            <CardDescription>Deleting a timeline can be undone from Trash for 30 days.</CardDescription>
          </CardHeader>
          <CardContent>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 size={16} /> Delete timeline
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete "{timeline.title}"?</AlertDialogTitle>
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
          </CardContent>
        </Card>
      )}
    </div>
  );
}
