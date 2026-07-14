import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUserFromBackend } from "@/lib/backendClient";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserMenu } from "@/components/shared/user-menu";
import { CreditsBadge } from "@/components/shared/credits-badge";
import styles from "./layout.module.scss";

export default async function AppLayout({ children }) {
  const user = await getCurrentUserFromBackend();
  if (!user) redirect("/login");

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/dashboard">
            <Logo />
          </Link>
          <div className={styles.actions}>
            <CreditsBadge />
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
