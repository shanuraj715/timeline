"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Calendar, EyeOff, Globe, Loader2, Phone } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { COUNTRIES } from "@/lib/countries";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/shared/logo";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import styles from "./page.module.scss";

// lucide-react has no Mars/Venus/gender-symbol glyphs (checked — this
// version doesn't ship any), so male/female/other use the actual
// astrological gender symbols as plain text instead of a mismatched
// stand-in icon; they inherit the pill's own text color automatically,
// same as an SVG icon would via currentColor. "Prefer not to say" isn't a
// gender symbol to begin with, so it gets an actual icon (EyeOff, for
// "kept private") rather than a symbol of its own.
const GENDERS = [
  { value: "male", label: "Male", symbol: "♂" },
  { value: "female", label: "Female", symbol: "♀" },
  { value: "other", label: "Other", symbol: "⚧" },
  { value: "prefer_not_to_say", label: "Prefer not to say", icon: EyeOff },
];

// Matches register/page.jsx's own entrance curve/timing.
const EASE = [0.32, 0.72, 0, 1];

// Google signup can't collect dob/gender the way password registration
// does (Google's profile scope doesn't carry either) — this fills the same
// fields in afterward via PATCH /api/auth/profile, gated in front of every
// dashboard/timeline/invite route by (app)/layout.jsx until it's done.
export default function CompleteProfilePage() {
  const { user, loading, completeProfile } = useAuth();
  const router = useRouter();

  const [form, setForm] = useState({ dob: "", gender: "", phone: "", country: "" });
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // A signed-out visitor never reaches this page (middleware redirects to
  // /login first); a signed-in one whose profile is already complete —
  // e.g. they finished this step in another tab, or landed here directly —
  // gets sent straight through instead of being asked again.
  useEffect(() => {
    if (!loading && user && !user.needsProfileCompletion) {
      router.replace("/dashboard");
    }
  }, [loading, user, router]);

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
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
      await completeProfile(form);
      router.push("/dashboard");
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fieldErrors || {});
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || !user) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className={styles.wrapper}
    >
      <div className={styles.headerBlock}>
        <Logo />
        <p className={styles.tagline}>Just a couple more details to finish setting up your account.</p>
      </div>

      <Card glass className={styles.card}>
        <form onSubmit={handleSubmit} className={styles.form}>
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
                  <span className={styles.genderIcon} aria-hidden="true">
                    {g.icon ? <g.icon size={16} /> : g.symbol}
                  </span>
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

          <Button type="submit" disabled={submitting} className={styles.submitBtn}>
            {submitting && <Loader2 size={16} className={styles.spinIcon} />}
            Continue
          </Button>
        </form>
      </Card>
    </motion.div>
  );
}
