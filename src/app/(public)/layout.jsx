import { getPublicNav, getPublicFooter, getCurrentUserFromBackend, getPublicBranding } from "@/lib/backendClient";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { InternalLinkRouter } from "@/components/public/internal-link-router";
import styles from "./layout.module.scss";

export default async function PublicLayout({ children }) {
  // Logo itself already gets branding for free via BrandingProvider (fetched
  // once at the root layout) — this second fetch is only for the footer's
  // own tagline/copyright text, which needs the raw values, not just the
  // logo mark. Same "each server component fetches what it needs" pattern
  // as the rest of this file (nav/footer/user are all independent calls too).
  const [navItems, footerColumns, user, branding] = await Promise.all([
    getPublicNav(),
    getPublicFooter(),
    getCurrentUserFromBackend(),
    getPublicBranding(),
  ]);

  return (
    <div className={styles.page}>
      <PublicHeader navItems={navItems} user={user} />
      <main className={styles.main}>{children}</main>
      <PublicFooter columns={footerColumns} branding={branding} />
      <InternalLinkRouter selector="[data-cms-content]" />
    </div>
  );
}
