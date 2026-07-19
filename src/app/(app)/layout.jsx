import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUserFromBackend, getPublicFooter } from "@/lib/backendClient";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserMenu } from "@/components/shared/user-menu";
import { CreditsBadge } from "@/components/shared/credits-badge";
import { VerifyEmailBanner } from "@/components/shared/verify-email-banner";
import { PublicFooter } from "@/components/public/public-footer";
import styles from "./layout.module.scss";

export default async function AppLayout({ children }) {
  const [user, footerColumns] = await Promise.all([getCurrentUserFromBackend(), getPublicFooter()]);
  if (!user) redirect("/login");
  // Google signup can't collect dob/gender the way password registration
  // does (see User.toSafeJSON's needsProfileCompletion) — every route this
  // layout wraps (dashboard, timeline, invite) is gated behind finishing
  // that step first, same as an unverified/logged-out visitor is gated
  // behind /login above.
  if (user.needsProfileCompletion) redirect("/complete-profile");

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
      {!user.emailVerified && <VerifyEmailBanner />}
      <main className={styles.main}>{children}</main>
      <PublicFooter columns={footerColumns} />
    </div>
  );
}
