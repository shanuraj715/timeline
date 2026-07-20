"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, Mail, Lock } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { getRecaptchaToken } from "@/lib/recaptcha";
import { Logo } from "@/components/shared/logo";
import { BackToHomeLink } from "@/components/shared/back-to-home-link";
import { GoogleSignInButton } from "@/components/shared/google-signin-button";
import { useGoogleSignInEnabled } from "@/lib/googleAuth";
import { AdSlot } from "@/components/shared/ad-slot";
import { AdblockGate } from "@/components/shared/adblock-gate";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import styles from "./page.module.scss";

const GOOGLE_ERROR_MESSAGES = {
  google_failed: "Google sign-in didn't work. Please try again.",
  account_locked: "This account is temporarily locked. Try again later.",
  account_banned: "This account has been suspended.",
};

// `next` only ever comes from middleware.js's own redirects (always an
// internal pathname) in normal use, but it's still attacker-controlled —
// anyone can send someone a link like /login?next=https://evil.example.
// Only accept it if it's genuinely a same-site path: must start with a
// single "/", not "//" or "/\", both of which a browser treats as
// protocol-relative — i.e. an absolute URL to a *different* origin, same
// as a bare "https://evil.example" would be.
function safeNextPath(value) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/dashboard";
  return value;
}

export default function LoginPage() {
  return (
    <AdblockGate>
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </AdblockGate>
  );
}

function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const googleEnabled = useGoogleSignInEnabled();

  // The Google button navigates away entirely (see google-signin-button.jsx)
  // and only ever comes back here on failure, landing with an error code in
  // the URL rather than in any component state a normal submit would set.
  useEffect(() => {
    const googleError = searchParams.get("error");
    if (!googleError) return;
    toast.error(GOOGLE_ERROR_MESSAGES[googleError] || "Something went wrong signing in with Google.");
    const url = new URL(window.location.href);
    url.searchParams.delete("error");
    router.replace(url.pathname + url.search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const recaptchaToken = await getRecaptchaToken("login").catch(() => null);
      await login({ email, password, rememberMe, recaptchaToken });
      router.push(next);
    } catch (err) {
      setError(err.message);
      if (err.code !== "ACCOUNT_LOCKED" && err.code !== "INVALID_CREDENTIALS") {
        toast.error(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
      className={styles.wrapper}
    >
      <BackToHomeLink />

      {/* AD: login_rail_left/right — docked to the viewport edges, desktop-only
          by default (see components/shared/ad-slot.jsx). */}
      <AdSlot placement="login_rail_left" className={styles.adRailLeft} />
      <AdSlot placement="login_rail_right" className={styles.adRailRight} />

      <div className={styles.headerBlock}>
        <Logo />
        <p className={styles.tagline}>
          Your family's memories, kept safe in one private place.
        </p>
      </div>

      <Card glass className={styles.card}>
        {googleEnabled && (
          <>
            <GoogleSignInButton />
            <div className={styles.divider}>
              <span>or</span>
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} action="/login" method="post" className={styles.form}>
          <div className={styles.field}>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="username"
              type="email"
              autoComplete="username"
              required
              icon={<Mail size={16} />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className={styles.field}>
            <div className={styles.passwordLabelRow}>
              <Label htmlFor="password">Password</Label>
            </div>
            <div className={styles.passwordWrap}>
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                icon={<Lock size={16} />}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                inputClassName={styles.passwordInput}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className={styles.toggleVisibility}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <label className={styles.checkboxLabel}>
            <Checkbox checked={rememberMe} onCheckedChange={setRememberMe} />
            Remember me
          </label>

          {error && (
            <p className={styles.errorBox}>
              {error}
            </p>
          )}

          <Button type="submit" disabled={submitting} className={styles.submitBtn}>
            {submitting && <Loader2 size={16} className={styles.spinIcon} />}
            Sign in
          </Button>
        </form>
      </Card>

      {/* AD: login_bottom — see components/shared/ad-slot.jsx for the full placement map */}
      <AdSlot placement="login_bottom" className={styles.adSlot} />

      <p className={styles.footerText}>
        New here?{" "}
        <Link href="/register" className={styles.footerLink}>
          Create an account
        </Link>
      </p>
    </motion.div>
  );
}
