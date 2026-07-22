"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Calendar, Globe, LogOut, Loader2, MonitorSmartphone, Phone, ShieldAlert } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { apiFetch, ApiError } from "@/lib/apiClient";
import { GENDERS } from "@/lib/genderOptions";
import { COUNTRIES } from "@/lib/countries";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import styles from "./page.module.scss";

// Checked entirely client-side before ever uploading anything — the
// backend (see timeline-backend's lib/media/avatar.js) rejects a non-square
// image outright rather than auto-cropping it, so catching this here saves
// a round trip for the common case of picking the wrong file by mistake.
function isImageSquare(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img.naturalWidth === img.naturalHeight);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(false);
    };
    img.src = url;
  });
}

function toDateInputValue(date) {
  if (!date) return "";
  return new Date(date).toISOString().slice(0, 10);
}

export default function ProfilePage() {
  const { user, changePassword } = useAuth();
  const router = useRouter();

  return (
    <div className={styles.container}>
      <div>
        <h1 className={styles.title}>Profile</h1>
        <p className={styles.subtitle}>
          Manage your account, password, and active sessions.
        </p>
      </div>

      <AccountCard user={user} />
      <ChangePasswordCard changePassword={changePassword} onDone={() => router.push("/login")} />
      <SessionsCard />
    </div>
  );
}

function AccountCard({ user }) {
  const { updateProfile, uploadAvatar } = useAuth();
  const fileInputRef = useRef(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [form, setForm] = useState({ firstName: "", lastName: "", dob: "", gender: "", phone: "", country: "" });
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Reset the form whenever the underlying user data actually changes
  // (first load, or right after a save) — not on every render.
  useEffect(() => {
    if (!user) return;
    setForm({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      dob: toDateInputValue(user.dob),
      gender: user.gender || "",
      phone: user.phone || "",
      country: user.country || "",
    });
  }, [user]);

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handlePickAvatar() {
    fileInputRef.current?.click();
  }

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be re-picked later (e.g. after fixing it elsewhere)
    if (!file) return;

    if (!(await isImageSquare(file))) {
      toast.error("Please choose a square image — equal width and height.");
      return;
    }

    setUploadingAvatar(true);
    try {
      await uploadAvatar(file);
      toast.success("Profile photo updated");
    } catch (err) {
      toast.error(err.message || "Couldn't upload that image");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setSubmitting(true);
    try {
      await updateProfile({
        firstName: form.firstName,
        lastName: form.lastName,
        dob: form.dob || undefined,
        gender: form.gender || undefined,
        phone: form.phone || undefined,
        country: form.country || undefined,
      });
      toast.success("Profile updated");
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fieldErrors || {});
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Account</CardTitle>
        {user?.createdAt && (
          <CardDescription>Member since {new Date(user.createdAt).toLocaleDateString()}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <div className={styles.avatarRow}>
          <Avatar className={styles.avatarLarge}>
            <AvatarImage src={user?.avatarUrl || undefined} alt={user?.name} />
            <AvatarFallback>{initials(user?.name)}</AvatarFallback>
          </Avatar>
          <div>
            <Button type="button" variant="outline" size="sm" onClick={handlePickAvatar} disabled={uploadingAvatar}>
              {uploadingAvatar && <Loader2 size={14} className={styles.spinIcon} />}
              Change photo
            </Button>
            <p className={styles.avatarHint}>Square images only (equal width and height).</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className={styles.hiddenInput}
            onChange={handleAvatarChange}
          />
        </div>

        <Separator className={styles.accountDivider} />

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <Label htmlFor="firstName">First name</Label>
              <Input
                id="firstName"
                required
                value={form.firstName}
                onChange={(e) => setField("firstName", e.target.value)}
              />
              {fieldErrors.firstName && <p className={styles.fieldError}>{fieldErrors.firstName[0]}</p>}
            </div>
            <div className={styles.field}>
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                required
                value={form.lastName}
                onChange={(e) => setField("lastName", e.target.value)}
              />
              {fieldErrors.lastName && <p className={styles.fieldError}>{fieldErrors.lastName[0]}</p>}
            </div>
          </div>

          <div className={styles.field}>
            <Label>Email</Label>
            <p className={styles.rowValue}>{user?.email}</p>
          </div>

          <div className={styles.field}>
            <Label htmlFor="dob">Date of birth</Label>
            <Input
              id="dob"
              type="date"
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

          {error && <p className={styles.errorText}>{error}</p>}
          <Button type="submit" disabled={submitting} className={styles.submitBtn}>
            {submitting && <Loader2 size={16} className={styles.spinIcon} />}
            Save changes
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function ChangePasswordCard({ changePassword, onDone }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await changePassword({ currentPassword, newPassword });
      toast.success(res.message || "Password changed");
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Change password</CardTitle>
        <CardDescription>You'll be signed out of every device after this.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <Label htmlFor="current-password">Current password</Label>
            <Input
              id="current-password"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className={styles.field}>
            <Label htmlFor="new-password">New password</Label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          {error && <p className={styles.errorText}>{error}</p>}
          <Button type="submit" disabled={submitting} className={styles.submitBtn}>
            {submitting && <Loader2 size={16} className={styles.spinIcon} />}
            Update password
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function SessionsCard() {
  const { revokeOtherSessions } = useAuth();
  const [sessions, setSessions] = useState(null);
  const [revoking, setRevoking] = useState(null);
  const [revokingOthers, setRevokingOthers] = useState(false);

  async function load() {
    try {
      const data = await apiFetch("/api/auth/sessions");
      setSessions(data.sessions);
    } catch (err) {
      if (err instanceof ApiError) toast.error(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function revoke(id) {
    setRevoking(id);
    try {
      await apiFetch(`/api/auth/sessions/${id}`, { method: "DELETE" });
      setSessions((prev) => prev.filter((s) => s.id !== id));
      toast.success("Session signed out");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRevoking(null);
    }
  }

  async function revokeOthers() {
    setRevokingOthers(true);
    try {
      await revokeOtherSessions();
      setSessions((prev) => prev.filter((s) => s.isCurrent));
      toast.success("Signed out of every other device");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRevokingOthers(false);
    }
  }

  const hasOtherSessions = sessions?.some((s) => !s.isCurrent);

  return (
    <Card>
      <CardHeader className={styles.sessionsHeader}>
        <div>
          <CardTitle>Active sessions</CardTitle>
          <CardDescription>Devices currently signed in to your account.</CardDescription>
        </div>
        {hasOtherSessions && (
          <Button type="button" variant="ghost" size="sm" onClick={revokeOthers} disabled={revokingOthers}>
            {revokingOthers && <Loader2 size={14} className={styles.spinIcon} />}
            Sign out all other devices
          </Button>
        )}
      </CardHeader>
      <CardContent className={styles.sessionsContent}>
        {sessions === null && (
          <p className={styles.mutedText}>Loading…</p>
        )}
        {sessions?.length === 0 && (
          <p className={styles.mutedText}>No other active sessions.</p>
        )}
        {sessions?.map((s, i) => (
          <div key={s.id}>
            {i > 0 && <Separator className={styles.divider} />}
            <div className={styles.sessionRow}>
              <div className={styles.sessionLeft}>
                <MonitorSmartphone size={16} className={styles.mutedIcon} />
                <div>
                  <p className={styles.deviceName}>
                    {s.device}
                    {s.isCurrent && <Badge variant="success">This device</Badge>}
                  </p>
                  <p className={styles.deviceMeta}>
                    Last active {new Date(s.lastUsedAt).toLocaleString()} · {s.ip}
                  </p>
                </div>
              </div>
              {!s.isCurrent && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => revoke(s.id)}
                  disabled={revoking === s.id}
                >
                  {revoking === s.id ? (
                    <Loader2 size={16} className={styles.spinIcon} />
                  ) : (
                    <LogOut size={16} />
                  )}
                  Sign out
                </Button>
              )}
            </div>
          </div>
        ))}
        <div className={styles.warningBox}>
          <ShieldAlert size={16} className={styles.warningIcon} />
          If you see a device you don't recognize, sign it out and change your password immediately.
        </div>
      </CardContent>
    </Card>
  );
}
