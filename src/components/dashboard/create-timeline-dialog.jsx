"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Plus } from "lucide-react";
import { useCreateTimeline, useTimelines } from "@/hooks/useTimelines";
import { usePlatformSettings } from "@/hooks/useSettings";
import { useCreditConfirm } from "@/hooks/useCreditConfirm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import styles from "@/components/dashboard/create-timeline-dialog.module.scss";

export function CreateTimelineDialog() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const router = useRouter();
  const createTimeline = useCreateTimeline();
  const { data: timelines } = useTimelines();
  const { data: settings } = usePlatformSettings();
  const { confirmSpend, dialog: creditConfirmDialog } = useCreditConfirm();

  async function handleSubmit(e) {
    e.preventDefault();

    if (settings && timelines) {
      const ownedCount = timelines.filter((t) => t.role === "owner").length;
      if (ownedCount >= settings.freeTimelinesPerAccount) {
        const ok = await confirmSpend({
          cost: settings.creditsPerExtraTimeline,
          description: `You've used your ${settings.freeTimelinesPerAccount} free timeline${
            settings.freeTimelinesPerAccount === 1 ? "" : "s"
          }. Creating another one costs ${settings.creditsPerExtraTimeline} credits from your balance.`,
        });
        if (!ok) return;
      }
    }

    try {
      const { timeline } = await createTimeline.mutateAsync({ title, description });
      setOpen(false);
      setTitle("");
      setDescription("");
      toast.success(`"${timeline.title}" created`);
      router.push(`/dashboard/timelines/${timeline.slug}`);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus size={16} /> New timeline
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a timeline</DialogTitle>
          <DialogDescription>
            A timeline is a private collection of memories, organized chronologically.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <Label htmlFor="timeline-title">Title</Label>
            <Input
              id="timeline-title"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Our Childhood"
            />
          </div>
          <div className={styles.field}>
            <Label htmlFor="timeline-description">Description (optional)</Label>
            <Textarea
              id="timeline-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="A collection of our family's favorite moments."
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={createTimeline.isPending}>
              {createTimeline.isPending && <Loader2 size={16} className={styles.spinIcon} />}
              Create timeline
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
      {creditConfirmDialog}
    </Dialog>
  );
}
