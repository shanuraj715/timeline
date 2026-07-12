"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Plus } from "lucide-react";
import { useCreateTimeline } from "@/hooks/useTimelines";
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

export function CreateTimelineDialog() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const router = useRouter();
  const createTimeline = useCreateTimeline();

  async function handleSubmit(e) {
    e.preventDefault();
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
          <Plus className="h-4 w-4" /> New timeline
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a timeline</DialogTitle>
          <DialogDescription>
            A timeline is a private collection of memories, organized chronologically.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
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
          <div className="flex flex-col gap-1.5">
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
              {createTimeline.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Create timeline
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
