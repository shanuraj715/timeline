"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Loader2, Mail, Lock, User, Calendar, Phone, Globe, ArrowRight, ArrowLeft } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { getRecaptchaToken } from "@/lib/recaptcha";
import { COUNTRIES } from "@/lib/countries";
import { cn } from "@/lib/utils";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import styles from "./page.module.scss";

const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

// The site's own signature entrance curve — matches timeline-card.jsx,
// metadata-panel.jsx, and this page's own top-level fade+rise already.
const EASE = [0.32, 0.72, 0, 1];

const EMPTY_FORM = { firstName: "", lastName: "", email: "", password: "", dob: "", gender: "", phone: "", country: "" };

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const googleEnabled = useGoogleSignInEnabled();

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  // Step 1 -> 2 is client-side only, no request yet — just enough of a
  // sanity check that nobody advances past an obviously-incomplete step.
  // The real, authoritative validation is still the backend's registerSchema;
  // this is purely so the "Continue" button doesn't silently do nothing.
  function goToStep2(e) {
    e.preventDefault();
    setError(null);
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim() || form.password.length < 8) {
      setError("Fill in every field — password needs at least 8 characters.");
      return;
    }
    setStep(2);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!form.dob || !form.gender) {
      setError("Date of birth and gender are required.");
      return;
    }

    setSubmitting(true);
    try {
      const recaptchaToken = await getRecaptchaToken("register").catch(() => null);
      await register({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        password: form.password,
        dob: form.dob,
        gender: form.gender,
        phone: form.phone || undefined,
        country: form.country || undefined,
        recaptchaToken,
      });
      router.push("/dashboard");
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fieldErrors || {});
      // A rejected step-1 field (most commonly "email already exists")
      // needs to be visible again, not left stuck behind step 2.
      const step1Fields = ["firstName", "lastName", "email", "password"];
      if (step1Fields.some((key) => err.fieldErrors?.[key])) {
        setStep(1);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AdblockGate>
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className={styles.wrapper}
    >
      <BackToHomeLink />

      {/* AD: register_rail_left/right — docked to the viewport edges, desktop-only
          by default (see components/shared/ad-slot.jsx). */}
      <AdSlot placement="register_rail_left" className={styles.adRailLeft} />
      <AdSlot placement="register_rail_right" className={styles.adRailRight} />

      <div className={styles.headerBlock}>
        <Logo />
        <p className={styles.tagline}>
          Create a private home for your family&apos;s photos and videos.
        </p>
      </div>

      <Card glass className={styles.card}>
        <div className={styles.stepIndicator} aria-hidden="true">
          <span className={cn(styles.stepDot, step >= 1 && styles.stepDotActive)} />
          <span className={cn(styles.stepDot, step >= 2 && styles.stepDotActive)} />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {step === 1 ? (
            <motion.form
              key="step1"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.3, ease: EASE }}
              onSubmit={goToStep2}
              action="/register"
              method="post"
              className={styles.form}
            >
              {googleEnabled && (
                <>
                  <GoogleSignInButton />
                  <div className={styles.divider}>
                    <span>or</span>
                  </div>
                </>
              )}

              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <Label htmlFor="firstName">First name</Label>
                  <Input
                    id="firstName"
                    autoComplete="given-name"
                    required
                    icon={<User size={16} />}
                    value={form.firstName}
                    onChange={(e) => setField("firstName", e.target.value)}
                    placeholder="Jamie"
                  />
                </div>
                <div className={styles.field}>
                  <Label htmlFor="lastName">Last name</Label>
                  <Input
                    id="lastName"
                    autoComplete="family-name"
                    required
                    icon={<User size={16} />}
                    value={form.lastName}
                    onChange={(e) => setField("lastName", e.target.value)}
                    placeholder="Doe"
                  />
                </div>
              </div>

              <div className={styles.field}>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="username"
                  type="email"
                  autoComplete="username"
                  required
                  icon={<Mail size={16} />}
                  value={form.email}
                  onChange={(e) => setField("email", e.target.value)}
                  placeholder="you@example.com"
                />
                {fieldErrors.email && <p className={styles.fieldError}>{fieldErrors.email[0]}</p>}
              </div>

              <div className={styles.field}>
                <Label htmlFor="password">Password</Label>
                <div className={styles.passwordWrap}>
                  <Input
                    id="password"
                    name="new-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    icon={<Lock size={16} />}
                    inputClassName={styles.passwordInput}
                    value={form.password}
                    onChange={(e) => setField("password", e.target.value)}
                    placeholder="At least 8 characters"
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
                {fieldErrors.password && <p className={styles.fieldError}>{fieldErrors.password[0]}</p>}
              </div>

              {error && <p className={styles.errorBox}>{error}</p>}

              <Button type="submit" className={styles.submitBtn}>
                Continue <ArrowRight size={16} />
              </Button>
            </motion.form>
          ) : (
            <motion.form
              key="step2"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.3, ease: EASE }}
              onSubmit={handleSubmit}
              className={styles.form}
            >
              <div className={styles.field}>
                <Label htmlFor="dob">Date of birth</Label>
                <Input
                  id="dob"
                  type="date"
                  required
                  icon={<Calendar size={16} />}
                  value={form.dob}
                  onChange={(e) => setField("dob", e.target.value)}
                />
                {fieldErrors.dob && <p className={styles.fieldError}>{fieldErrors.dob[0]}</p>}
              </div>

              <div className={styles.field}>
                <Label>Gender</Label>
                <div className={styles.genderGrid}>
                  {GENDERS.map((g) => (
                    <button
                      key={g.value}
                      type="button"
                      aria-pressed={form.gender === g.value}
                      className={cn(styles.genderPill, form.gender === g.value && styles.genderPillActive)}
                      onClick={() => setField("gender", g.value)}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
                {fieldErrors.gender && <p className={styles.fieldError}>{fieldErrors.gender[0]}</p>}
              </div>

              <div className={styles.field}>
                <Label htmlFor="phone">Phone (optional)</Label>
                <Input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  icon={<Phone size={16} />}
                  value={form.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                  placeholder="+1 555 123 4567"
                />
              </div>

              <div className={styles.field}>
                <Label htmlFor="country">Country (optional)</Label>
                <Select value={form.country} onValueChange={(v) => setField("country", v)}>
                  <SelectTrigger id="country">
                    <span className={styles.selectValueGroup}>
                      <Globe size={16} className={styles.selectIcon} />
                      <SelectValue placeholder="Select your country" />
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {error && <p className={styles.errorBox}>{error}</p>}

              <div className={styles.stepButtons}>
                <Button type="button" variant="outline" onClick={() => setStep(1)} disabled={submitting}>
                  <ArrowLeft size={16} /> Back
                </Button>
                <Button type="submit" disabled={submitting} className={styles.submitBtn}>
                  {submitting && <Loader2 size={16} className={styles.spinIcon} />}
                  Create account
                </Button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </Card>

      {/* AD: register_bottom — see components/shared/ad-slot.jsx for the full placement map */}
      <AdSlot placement="register_bottom" className={styles.adSlot} />

      <p className={styles.footerText}>
        Already have an account?{" "}
        <Link href="/login" className={styles.footerLink}>
          Sign in
        </Link>
      </p>
    </motion.div>
    </AdblockGate>
  );
}
