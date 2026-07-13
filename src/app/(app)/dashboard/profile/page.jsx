"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, LogOut, MonitorSmartphone, ShieldAlert } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { apiFetch, ApiError } from "@/lib/apiClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import styles from "./page.module.scss";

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

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent className={styles.accountContent}>
          <div className={styles.row}>
            <span className={styles.rowLabel}>Name</span>
            <span className={styles.rowValue}>{user?.name}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.rowLabel}>Email</span>
            <span className={styles.rowValue}>{user?.email}</span>
          </div>
        </CardContent>
      </Card>

      <ChangePasswordCard changePassword={changePassword} onDone={() => router.push("/login")} />
      <SessionsCard />
    </div>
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
  const [sessions, setSessions] = useState(null);
  const [revoking, setRevoking] = useState(null);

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

  return (
    <Card>
      <CardHeader>
        <CardTitle>Active sessions</CardTitle>
        <CardDescription>Devices currently signed in to your account.</CardDescription>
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
