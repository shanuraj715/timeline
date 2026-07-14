"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, Monitor, Moon, Sun, LogOut, Trash2 } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useTheme } from "@/components/providers/theme-provider";
import { ApiError } from "@/lib/apiClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import styles from "./page.module.scss";

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export default function SettingsPage() {
  return (
    <div className={styles.container}>
      <div>
        <h1 className={styles.title}>Settings</h1>
        <p className={styles.subtitle}>Appearance, security, and account controls.</p>
      </div>

      <AppearanceCard />
      <SecurityCard />
      <DangerZoneCard />
    </div>
  );
}

function AppearanceCard() {
  const { theme, setTheme } = useTheme();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
        <CardDescription>Choose how Timeline looks on this device.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className={styles.themeOptions}>
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => setTheme(value)}
              className={cn(styles.themeOption, theme === value && styles.themeOptionActive)}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function SecurityCard() {
  const { logout } = useAuth();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleSignOutEverywhere() {
    setLoggingOut(true);
    try {
      await logout({ everywhere: true });
      toast.success("Signed out of every device");
      router.push("/login");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to sign out");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Security</CardTitle>
        <CardDescription>
          Manage individual devices from your{" "}
          <Link href="/dashboard/profile" className={styles.inlineLink}>
            profile page
          </Link>
          , or sign out everywhere at once below.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" onClick={handleSignOutEverywhere} disabled={loggingOut}>
          {loggingOut ? <Loader2 size={16} className={styles.spinIcon} /> : <LogOut size={16} />}
          Sign out of all devices
        </Button>
      </CardContent>
    </Card>
  );
}

function DangerZoneCard() {
  const { deleteAccount } = useAuth();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);

  async function handleDelete() {
    setSubmitting(true);
    setError(null);
    try {
      await deleteAccount({ password });
      toast.success("Account deleted");
      router.push("/");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to delete account";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className={styles.dangerCard}>
      <CardHeader>
        <CardTitle className={styles.dangerTitle}>Danger zone</CardTitle>
        <CardDescription>
          Permanently delete your account. You must transfer or delete any timelines you own first.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AlertDialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) { setPassword(""); setError(null); } }}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive">
              <Trash2 size={16} /> Delete account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                This can't be undone. Enter your password to confirm.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className={styles.field}>
              <Label htmlFor="delete-password">Password</Label>
              <Input
                id="delete-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {error && <p className={styles.errorText}>{error}</p>}
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  handleDelete();
                }}
                disabled={submitting || !password}
                className={styles.destructiveAction}
              >
                {submitting && <Loader2 size={16} className={styles.spinIcon} />}
                Delete account
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
