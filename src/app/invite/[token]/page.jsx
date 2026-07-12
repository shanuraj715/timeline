"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, MailCheck } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/apiClient";
import { Logo } from "@/components/shared/logo";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function InvitePage({ params }) {
  const { token } = use(params);
  const router = useRouter();
  const [invitation, setInvitation] = useState(null);
  const [error, setError] = useState(null);
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    apiFetch(`/api/invitations/${token}`)
      .then((data) => setInvitation(data.invitation))
      .catch((err) => setError(err.message));
  }, [token]);

  async function handleAccept() {
    setAccepting(true);
    try {
      const data = await apiFetch(`/api/invitations/${token}/accept`, { method: "POST" });
      toast.success("Welcome to the timeline!");
      router.push(`/timeline/${data.slug}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to accept invitation");
    } finally {
      setAccepting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-(--color-canvas) px-4 dark:bg-(--color-canvas-dark)">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <Card glass className="p-2">
          <CardHeader className="items-center text-center">
            <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-(--color-accent-soft) dark:bg-(--color-accent-soft-dark)">
              <MailCheck className="h-6 w-6 text-(--color-accent)" />
            </span>
            <CardTitle>You've been invited</CardTitle>
            {!invitation && !error && <CardDescription>Loading invitation…</CardDescription>}
            {error && <CardDescription className="text-(--color-danger)">{error}</CardDescription>}
            {invitation && (
              <CardDescription>
                {invitation.invitedBy} invited you to join{" "}
                <span className="font-medium text-(--color-ink) dark:text-(--color-ink-dark)">
                  {invitation.timeline?.title}
                </span>{" "}
                as a <span className="capitalize">{invitation.role}</span>.
              </CardDescription>
            )}
          </CardHeader>
          {invitation?.status === "pending" && invitation.emailMatches && (
            <CardContent>
              <Button className="w-full" onClick={handleAccept} disabled={accepting}>
                {accepting && <Loader2 className="h-4 w-4 animate-spin" />}
                Accept invitation
              </Button>
            </CardContent>
          )}
          {invitation && !invitation.emailMatches && (
            <CardContent>
              <p className="text-center text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
                This invitation was sent to <strong>{invitation.email}</strong>. Log in with that
                email to accept it.
              </p>
            </CardContent>
          )}
          {invitation && invitation.status !== "pending" && (
            <CardContent>
              <p className="text-center text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
                This invitation is {invitation.status}.
              </p>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
