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

export default function ProfilePage() {
  const { user, changePassword } = useAuth();
  const router = useRouter();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8 flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="mt-1 text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
          Manage your account, password, and active sessions.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          <div className="flex justify-between">
            <span className="text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">Name</span>
            <span className="font-medium">{user?.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">Email</span>
            <span className="font-medium">{user?.email}</span>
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
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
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
          <div className="flex flex-col gap-1.5">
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
          {error && <p className="text-sm text-(--color-danger)">{error}</p>}
          <Button type="submit" disabled={submitting} className="self-start">
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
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
      <CardContent className="flex flex-col gap-1">
        {sessions === null && (
          <p className="text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">Loading…</p>
        )}
        {sessions?.length === 0 && (
          <p className="text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">No other active sessions.</p>
        )}
        {sessions?.map((s, i) => (
          <div key={s.id}>
            {i > 0 && <Separator className="my-3" />}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <MonitorSmartphone className="h-4 w-4 text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)" />
                <div>
                  <p className="text-sm font-medium flex items-center gap-2">
                    {s.device}
                    {s.isCurrent && <Badge variant="success">This device</Badge>}
                  </p>
                  <p className="text-xs text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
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
                  {revoking === s.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
                  Sign out
                </Button>
              )}
            </div>
          </div>
        ))}
        <div className="mt-2 flex items-start gap-2 rounded-lg bg-(--color-warning)/10 p-3 text-xs text-(--color-warning)">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          If you see a device you don't recognize, sign it out and change your password immediately.
        </div>
      </CardContent>
    </Card>
  );
}
