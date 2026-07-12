"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, UserPlus } from "lucide-react";
import { useCreateInvitation } from "@/hooks/useMembers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";

export function InviteDialog({ slug }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("viewer");
  const [inviteUrl, setInviteUrl] = useState(null);
  const createInvitation = useCreateInvitation(slug);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const { invitation } = await createInvitation.mutateAsync({ email, role });
      setInviteUrl(invitation.inviteUrl);
      toast.success(`Invitation created for ${email}`);
    } catch (err) {
      toast.error(err.message);
    }
  }

  function handleOpenChange(next) {
    setOpen(next);
    if (!next) {
      setEmail("");
      setRole("viewer");
      setInviteUrl(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus className="h-4 w-4" /> Invite
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite someone</DialogTitle>
          <DialogDescription>They'll need to sign in with this email to join.</DialogDescription>
        </DialogHeader>

        {!inviteUrl ? (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="invite-email">Email</Label>
              <Input
                id="invite-email"
                type="email"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="family@example.com"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Role</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="viewer">Viewer — can view &amp; search</SelectItem>
                  <SelectItem value="editor">Editor — can also upload &amp; edit</SelectItem>
                  <SelectItem value="admin">Admin — can also manage members</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={createInvitation.isPending}>
                {createInvitation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Create invitation
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
              Share this link with them — it expires in 7 days.
            </p>
            <div className="flex items-center gap-2">
              <Input readOnly value={inviteUrl} onFocus={(e) => e.target.select()} />
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  navigator.clipboard.writeText(inviteUrl);
                  toast.success("Copied to clipboard");
                }}
              >
                Copy
              </Button>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => handleOpenChange(false)}>
                Done
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
