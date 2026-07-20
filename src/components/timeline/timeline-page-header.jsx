"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { SettingsMenu } from "@/components/shared/settings-menu";
import { UserMenu } from "@/components/shared/user-menu";
import { CreditsBadge } from "@/components/shared/credits-badge";
import { cn } from "@/lib/utils";
import styles from "./timeline-page-header.module.scss";

// Same site-wide nav items as the public/dashboard headers (see
// components/public/public-header.jsx), squeezed into this page's
// breadcrumb-style header: Logo + "/" + timeline title stay first, nav
// links follow at md+ (behind the hamburger below that, same breakpoint
// public-header.jsx uses), then the existing timeline-specific actions
// (credits/settings/account) on the right — those were already
// icon-sized and visible at every width before this change, so unlike
// public-header.jsx's own actions bar, they don't need a desktop-only
// wrapper here; only the new nav row does.
export function TimelinePageHeader({ navItems, user, timeline, slug, role }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const desktopNavItems = navItems.filter((item) => item.showOnTablet !== false || item.showOnDesktop !== false);
  const mobileNavItems = navItems.filter((item) => item.showOnMobile !== false);

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <div className={styles.left}>
          <Link href={user ? "/dashboard" : "/"} className={styles.logoLink}>
            <Logo className={styles.logoLabel} />
          </Link>
          <span className={styles.separator}>/</span>
          <span className={styles.timelineTitle}>{timeline.title}</span>
        </div>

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

        <div className={styles.right}>
          <CreditsBadge />
          <SettingsMenu slug={slug} role={role} />
          {user ? (
            <UserMenu />
          ) : (
            <Link href={`/login?next=${encodeURIComponent(`/timeline/${slug}`)}`} className={styles.loginLink}>
              Log in
            </Link>
          )}
          {(mobileNavItems.length > 0 || desktopNavItems.length > 0) && (
            <button
              type="button"
              className={styles.menuToggle}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          )}
        </div>
      </div>

      {/* Portaled for the same reason public-header.jsx's mobile panel is —
          .header here has no stacking context of its own today, but keeping
          this consistent with the other two headers avoids relying on that
          staying true. Only carries nav links: credits/settings/account are
          already visible up in .right regardless of viewport width, so
          they don't need a duplicate copy in here. */}
      {mounted &&
        createPortal(
          <div className={cn(styles.mobilePanel, mobileOpen && styles.mobilePanelOpen)} aria-hidden={!mobileOpen}>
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
          </div>,
          document.body
        )}
    </header>
  );
}
