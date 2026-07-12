"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import { useUpdateTimeline, useDeleteTimeline } from "@/hooks/useTimelines";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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

export function TimelineSettingsForm({ timeline, actorRole }) {
  const router = useRouter();
  const [title, setTitle] = useState(timeline.title);
  const [description, setDescription] = useState(timeline.description || "");
  const [allowMemberUploads, setAllowMemberUploads] = useState(
    timeline.settings?.allowMemberUploads ?? true
  );
  const updateTimeline = useUpdateTimeline(timeline.slug);
  const deleteTimeline = useDeleteTimeline(timeline.slug);
  const canEdit = actorRole === "owner" || actorRole === "admin";
  const canDelete = actorRole === "owner";

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await updateTimeline.mutateAsync({
        title,
        description,
        settings: { allowMemberUploads },
      });
      toast.success("Timeline updated");
    } catch (err) {
      toast.error(err.message);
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
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>General</CardTitle>
          <CardDescription>Basic details anyone with access will see.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={title}
                disabled={!canEdit}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                disabled={!canEdit}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <label className="flex items-center justify-between rounded-xl border border-black/8 dark:border-white/10 px-4 py-3">
              <div>
                <p className="text-sm font-medium">Allow editors to upload</p>
                <p className="text-xs text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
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
              <Button type="submit" disabled={updateTimeline.isPending} className="self-start">
                {updateTimeline.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Save changes
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      {canDelete && (
        <Card className="border-(--color-danger)/20">
          <CardHeader>
            <CardTitle className="text-(--color-danger)">Danger zone</CardTitle>
            <CardDescription>Deleting a timeline can be undone from Trash for 30 days.</CardDescription>
          </CardHeader>
          <CardContent>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 className="h-4 w-4" /> Delete timeline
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
