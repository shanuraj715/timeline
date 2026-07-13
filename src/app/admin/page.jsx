import { redirect } from "next/navigation";
import { getCurrentUserFromBackend } from "@/lib/backendClient";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserMenu } from "@/components/shared/user-menu";
import { AdminTabs } from "@/components/admin/admin-tabs";
import styles from "./page.module.scss";

export const metadata = { title: "Admin" };

export default async function AdminPage() {
  const user = await getCurrentUserFromBackend();
  if (!user) redirect("/login");
  if (user.role !== "superadmin") redirect("/dashboard");

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.brand}>
            <Logo />
            <span className={styles.badge}>Admin</span>
          </div>
          <div className={styles.actions}>
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </header>
      <main className={styles.main}>
        <h1 className={styles.title}>Admin panel</h1>
        <p className={styles.subtitle}>
          Platform-wide users, timelines, and security activity.
        </p>
        <AdminTabs />
      </main>
    </div>
  );
}
