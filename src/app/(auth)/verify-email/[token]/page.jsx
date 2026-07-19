"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle2, Loader2, MailWarning, XCircle } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/apiClient";
import { useAuth } from "@/components/providers/auth-provider";
import { Logo } from "@/components/shared/logo";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import styles from "./page.module.scss";

const EASE = [0.32, 0.72, 0, 1];

// The token proves ownership of the email address on its own (mailed only
// to that inbox) — this page works whether or not the visitor happens to be
// logged in, and doesn't require it. GET checks status first (safe/
// idempotent) so a re-visited or crawled link doesn't silently consume a
// still-valid token before the user's actually decided to click a button.
export default function VerifyEmailPage() {
  const { token } = useParams();
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [state, setState] = useState({ phase: "checking", email: null });
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch(`/api/auth/verify-email/${token}`)
      .then((data) => {
        if (!cancelled) setState({ phase: data.status, email: data.email || null });
      })
      .catch(() => {
        if (!cancelled) setState({ phase: "invalid", email: null });
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function confirm() {
    setConfirming(true);
    setError(null);
    try {
      await apiFetch(`/api/auth/verify-email/${token}`, { method: "POST" });
      setState((s) => ({ ...s, phase: "already_verified" }));
      await refreshUser?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setConfirming(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className={styles.wrapper}
    >
      <div className={styles.headerBlock}>
        <Logo />
      </div>

      <Card glass className={styles.card}>
        {state.phase === "checking" && (
          <div className={styles.statusBlock}>
            <Loader2 size={28} className={styles.spinIcon} />
            <p className={styles.statusText}>Checking your verification link…</p>
          </div>
        )}

        {state.phase === "valid" && (
          <div className={styles.statusBlock}>
            <MailWarning size={28} className={styles.iconNeutral} />
            <p className={styles.statusText}>Confirm that {state.email} is yours.</p>
            {error && <p className={styles.errorBox}>{error}</p>}
            <Button onClick={confirm} disabled={confirming} className={styles.actionBtn}>
              {confirming && <Loader2 size={16} className={styles.spinIcon} />}
              Confirm email address
            </Button>
          </div>
        )}

        {state.phase === "already_verified" && (
          <div className={styles.statusBlock}>
            <CheckCircle2 size={28} className={styles.iconSuccess} />
            <p className={styles.statusText}>Your email is verified.</p>
            <Button onClick={() => router.push("/dashboard")} className={styles.actionBtn}>
              Go to dashboard
            </Button>
          </div>
        )}

        {(state.phase === "expired" || state.phase === "invalid") && (
          <div className={styles.statusBlock}>
            <XCircle size={28} className={styles.iconDanger} />
            <p className={styles.statusText}>
              {state.phase === "expired"
                ? "This verification link has expired."
                : "This verification link is invalid."}
            </p>
            <p className={styles.hint}>
              You can request a new one from your{" "}
              <Link href="/dashboard/settings" className={styles.link}>
                account settings
              </Link>
              .
            </p>
          </div>
        )}
      </Card>
    </motion.div>
  );
}
