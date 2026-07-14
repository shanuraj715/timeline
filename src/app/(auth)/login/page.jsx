"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { getRecaptchaToken } from "@/lib/recaptcha";
import { Logo } from "@/components/shared/logo";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import styles from "./page.module.scss";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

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
      <div className={styles.headerBlock}>
        <Logo />
        <p className={styles.tagline}>
          Your family's memories, kept safe in one private place.
        </p>
      </div>

      <Card glass className={styles.card}>
        <form onSubmit={handleSubmit} action="/login" method="post" className={styles.form}>
          <div className={styles.field}>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="username"
              type="email"
              autoComplete="username"
              required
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={styles.passwordInput}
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

      <p className={styles.footerText}>
        New here?{" "}
        <Link href="/register" className={styles.footerLink}>
          Create an account
        </Link>
      </p>
    </motion.div>
  );
}
