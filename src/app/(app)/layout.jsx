import { redirect } from "next/navigation";
import { getCurrentUserFromBackend, getPublicFooter, getPublicNav } from "@/lib/backendClient";
import { PublicHeader } from "@/components/public/public-header";
import { VerifyEmailBanner } from "@/components/shared/verify-email-banner";
import { PublicFooter } from "@/components/public/public-footer";
import styles from "./layout.module.scss";

export default async function AppLayout({ children }) {
  const [user, footerColumns, navItems] = await Promise.all([
    getCurrentUserFromBackend(),
    getPublicFooter(),
    getPublicNav(),
  ]);
  if (!user) redirect("/login");
  // Google signup can't collect dob/gender the way password registration
  // does (see User.toSafeJSON's needsProfileCompletion) — every route this
  // layout wraps (dashboard, timeline, invite) is gated behind finishing
  // that step first, same as an unverified/logged-out visitor is gated
  // behind /login above.
  if (user.needsProfileCompletion) redirect("/complete-profile");

  return (
    <div className={styles.page}>
      <PublicHeader navItems={navItems} user={user} appMode />
      {!user.emailVerified && <VerifyEmailBanner />}
      <main className={styles.main}>{children}</main>
      <PublicFooter columns={footerColumns} />
    </div>
  );
}
