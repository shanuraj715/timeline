import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUserFromBackend, getPublicFooter } from "@/lib/backendClient";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserMenu } from "@/components/shared/user-menu";
import { CreditsBadge } from "@/components/shared/credits-badge";
import { PublicFooter } from "@/components/public/public-footer";
import styles from "./layout.module.scss";

export default async function AppLayout({ children }) {
  const [user, footerColumns] = await Promise.all([getCurrentUserFromBackend(), getPublicFooter()]);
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
      <PublicFooter columns={footerColumns} />
    </div>
  );
}
