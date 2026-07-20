import { redirect } from "next/navigation";
import { getCurrentUserFromBackend, getPublicFooter, getPublicNav } from "@/lib/backendClient";
import { PublicHeader } from "@/components/public/public-header";
import { VerifyEmailBanner } from "@/components/shared/verify-email-banner";
import { PublicFooter } from "@/components/public/public-footer";
import { AdSlot } from "@/components/shared/ad-slot";
import { AdblockGate } from "@/components/shared/adblock-gate";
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
  // layout wraps (the dashboard grid and every subpage under it) is gated
  // behind finishing that step first, same as an unverified/logged-out
  // visitor is gated behind /login above.
  if (user.needsProfileCompletion) redirect("/complete-profile");

  return (
    // Every route under this layout carries the same dashboard_banner ad
    // (main grid, billing, profile, settings, trash, manage-timeline), so
    // the adblock check lives here once rather than on each subpage.
    <AdblockGate>
      <div className={styles.page}>
        <PublicHeader navItems={navItems} user={user} appMode />
        {!user.emailVerified && <VerifyEmailBanner />}
        {/* AD: dashboard_banner — see components/shared/ad-slot.jsx for the full placement map */}
        <AdSlot placement="dashboard_banner" className={styles.adSlot} />
        <main className={styles.main}>{children}</main>
        <PublicFooter columns={footerColumns} />

        {/* AD: dashboard_rail_left/right — docked to the viewport edges, desktop-only
            by default (see components/shared/ad-slot.jsx). Rendered on every
            /dashboard/* page, including manage-timeline. */}
        <AdSlot placement="dashboard_rail_left" className={styles.adRailLeft} />
        <AdSlot placement="dashboard_rail_right" className={styles.adRailRight} />
      </div>
    </AdblockGate>
  );
}
