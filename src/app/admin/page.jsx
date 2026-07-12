import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserMenu } from "@/components/shared/user-menu";
import { AdminTabs } from "@/components/admin/admin-tabs";

export const metadata = { title: "Admin" };

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "superadmin") redirect("/dashboard");

  return (
    <div className="flex min-h-screen flex-col bg-(--color-canvas) dark:bg-(--color-canvas-dark)">
      <header className="sticky top-0 z-40 glass border-b border-black/5 dark:border-white/10">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="rounded-full bg-(--color-accent-soft) dark:bg-(--color-accent-soft-dark) px-2.5 py-0.5 text-xs font-medium text-(--color-accent)">
              Admin
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-semibold tracking-tight">Admin panel</h1>
        <p className="mt-1 text-sm text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
          Platform-wide users, timelines, and security activity.
        </p>
        <AdminTabs />
      </main>
    </div>
  );
}
