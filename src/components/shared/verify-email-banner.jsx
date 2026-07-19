"use client";

import { useState } from "react";
import { MailWarning, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/apiClient";
import styles from "@/components/shared/verify-email-banner.module.scss";

export function VerifyEmailBanner() {
  const [sending, setSending] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  async function resend() {
    setSending(true);
    try {
      const data = await apiFetch("/api/auth/resend-verification", { method: "POST" });
      toast.success(data.alreadyVerified ? "Your email is already verified." : "Verification email sent — check your inbox.");
      if (data.alreadyVerified) setDismissed(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={styles.banner}>
      <MailWarning size={16} className={styles.icon} />
      <span className={styles.text}>Please verify your email address to keep your account secure.</span>
      <button type="button" onClick={resend} disabled={sending} className={styles.action}>
        {sending && <Loader2 size={13} className={styles.spinIcon} />}
        Resend email
      </button>
    </div>
  );
}
