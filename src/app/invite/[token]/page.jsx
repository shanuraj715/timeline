"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, MailCheck } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/apiClient";
import { Logo } from "@/components/shared/logo";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import styles from "./page.module.scss";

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
    <div className={styles.pageWrap}>
      <div className={styles.inner}>
        <div className={styles.logoRow}>
          <Logo />
        </div>
        <Card glass className={styles.card}>
          <CardHeader className={styles.cardHeader}>
            <span className={styles.iconWrap}>
              <MailCheck size={24} className={styles.icon} />
            </span>
            <CardTitle>You've been invited</CardTitle>
            {!invitation && !error && <CardDescription>Loading invitation…</CardDescription>}
            {error && <CardDescription className={styles.errorDescription}>{error}</CardDescription>}
            {invitation && (
              <CardDescription>
                {invitation.invitedBy} invited you to join{" "}
                <span className={styles.highlight}>
                  {invitation.timeline?.title}
                </span>{" "}
                as a <span className={styles.capitalize}>{invitation.role}</span>.
              </CardDescription>
            )}
          </CardHeader>
          {invitation?.status === "pending" && invitation.emailMatches && (
            <CardContent>
              <Button className={styles.fullWidthBtn} onClick={handleAccept} disabled={accepting}>
                {accepting && <Loader2 size={16} className={styles.spinIcon} />}
                Accept invitation
              </Button>
            </CardContent>
          )}
          {invitation && !invitation.emailMatches && (
            <CardContent>
              <p className={styles.bodyText}>
                This invitation was sent to <strong>{invitation.email}</strong>. Log in with that
                email to accept it.
              </p>
            </CardContent>
          )}
          {invitation && invitation.status !== "pending" && (
            <CardContent>
              <p className={styles.bodyText}>
                This invitation is {invitation.status}.
              </p>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
