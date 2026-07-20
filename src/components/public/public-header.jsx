"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { CreditsBadge } from "@/components/shared/credits-badge";
import { UserMenu } from "@/components/shared/user-menu";
import { useAuth } from "@/components/providers/auth-provider";
import { cn } from "@/lib/utils";
import styles from "./public-header.module.scss";

// `appMode` is used by the (app) layout (dashboard/timeline/settings/etc.) —
// same nav items, logo, and mobile drawer as the public marketing header,
// but the CTA slot becomes the full account menu (profile/settings/logout)
// instead of a "Dashboard"/"Log in" link, since every appMode caller is
// already behind the login redirect in that layout and a "Dashboard" link
// would be a no-op link to the page you're already on.
export function PublicHeader({ navItems, user, appMode = false }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { logout } = useAuth();
  const router = useRouter();

  async function handleMobileLogout() {
    setMobileOpen(false);
    await logout();
    router.push("/login");
  }
  // Portaling to document.body needs a client-mounted check — document
  // doesn't exist during this "use client" component's server render pass.
  // See the mobilePanel portal below for why it needs to escape .header's
  // DOM position at all.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Per-item visibility (see timeline-admin's Navigation page) — the mobile
  // drawer and desktop bar are two separate render paths, so each just
  // filters the item out entirely when it's off for every breakpoint that
  // path can ever show. The desktop bar's tablet-vs-desktop split within
  // itself (both live in the same md+ .nav) can't be filtered in JS the
  // same way — a single item needs to appear at one width and not the
  // other — so that's handled by data-tablet/data-desktop attributes and a
  // CSS media-query cascade instead; see .navItem in the stylesheet.
  const desktopNavItems = navItems.filter((item) => item.showOnTablet !== false || item.showOnDesktop !== false);
  const mobileNavItems = navItems.filter((item) => item.showOnMobile !== false);

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.logoLink} onClick={() => setMobileOpen(false)}>
          <Logo />
        </Link>

        <nav className={styles.nav}>
          {desktopNavItems.map((item) => (
            <div
              key={item.id}
              className={styles.navItem}
              data-tablet={String(item.showOnTablet !== false)}
              data-desktop={String(item.showOnDesktop !== false)}
            >
              <Link href={item.url} target={item.openInNewTab ? "_blank" : undefined} className={styles.navLink}>
                {item.label}
              </Link>
              {item.children?.length > 0 && (
                <div className={styles.dropdown}>
                  {item.children.map((child) => (
                    <Link
                      key={child.id}
                      href={child.url}
                      target={child.openInNewTab ? "_blank" : undefined}
                      className={styles.dropdownLink}
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className={styles.actions}>
          <CreditsBadge className={styles.desktopOnly} />
          <ThemeToggle />
          {appMode ? (
            <UserMenu />
          ) : (
            <div className={styles.desktopOnly}>
              {user ? (
                <Link href="/dashboard" className={styles.ctaLink}>
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link href="/login" className={styles.ctaLink}>
                    Log in
                  </Link>
                  <Link href="/register" className={styles.ctaLinkPrimary}>
                    Sign up
                  </Link>
                </>
              )}
            </div>
          )}
          <button
            type="button"
            className={styles.menuToggle}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Portaled to document.body rather than left as a child of .header.
          .header is position: sticky with its own z-index, which makes it
          establish a stacking context — any descendant's z-index, no matter
          how high, only ever competes with .header's own siblings at
          .header's z-index (40), never with the rest of the page directly.
          That was the actual cause of "the menu's z-index is too low": no
          value set on the panel itself could ever fix it while it stayed
          inside .header. Same trap the media viewer's own panel hit before
          (see components/viewer/media-viewer.jsx) — portaling out is the
          real fix, not a bigger number. */}
      {mounted &&
        createPortal(
          <div className={cn(styles.mobilePanel, mobileOpen && styles.mobilePanelOpen)} aria-hidden={!mobileOpen}>
            <div className={styles.mobileCredits}>
              <CreditsBadge />
            </div>
            <nav className={styles.mobileNav}>
              {mobileNavItems.map((item) => (
                <div key={item.id} className={styles.mobileNavItem}>
                  <Link
                    href={item.url}
                    target={item.openInNewTab ? "_blank" : undefined}
                    className={styles.mobileNavLink}
                    onClick={() => setMobileOpen(false)}
                  >
                    {item.label}
                  </Link>
                  {item.children?.map((child) => (
                    <Link
                      key={child.id}
                      href={child.url}
                      target={child.openInNewTab ? "_blank" : undefined}
                      className={styles.mobileNavChildLink}
                      onClick={() => setMobileOpen(false)}
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              ))}
            </nav>
            <div className={styles.mobileActions}>
              {appMode ? (
                <>
                  <Link href="/dashboard/profile" className={styles.ctaLink} onClick={() => setMobileOpen(false)}>
                    Profile
                  </Link>
                  <Link href="/dashboard/settings" className={styles.ctaLink} onClick={() => setMobileOpen(false)}>
                    Settings
                  </Link>
                  <button type="button" className={styles.ctaLinkDanger} onClick={handleMobileLogout}>
                    Log out
                  </button>
                </>
              ) : user ? (
                <Link href="/dashboard" className={styles.ctaLinkPrimary} onClick={() => setMobileOpen(false)}>
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link href="/login" className={styles.ctaLink} onClick={() => setMobileOpen(false)}>
                    Log in
                  </Link>
                  <Link href="/register" className={styles.ctaLinkPrimary} onClick={() => setMobileOpen(false)}>
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </div>,
          document.body
        )}
    </header>
  );
}
