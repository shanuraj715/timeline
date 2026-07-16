import { getPublicNav, getPublicFooter, getCurrentUserFromBackend } from "@/lib/backendClient";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { InternalLinkRouter } from "@/components/public/internal-link-router";
import styles from "./layout.module.scss";

export default async function PublicLayout({ children }) {
  const [navItems, footerColumns, user] = await Promise.all([
    getPublicNav(),
    getPublicFooter(),
    getCurrentUserFromBackend(),
  ]);

  return (
    <div className={styles.page}>
      <PublicHeader navItems={navItems} user={user} />
      <main className={styles.main}>{children}</main>
      <PublicFooter columns={footerColumns} />
      <InternalLinkRouter selector="[data-cms-content]" />
    </div>
  );
}
