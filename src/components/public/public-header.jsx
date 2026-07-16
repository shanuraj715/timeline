"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { CreditsBadge } from "@/components/shared/credits-badge";
import { CurrencySwitcher } from "@/components/shared/currency-switcher";
import styles from "./public-header.module.scss";

export function PublicHeader({ navItems, user }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.logoLink} onClick={() => setMobileOpen(false)}>
          <Logo />
        </Link>

        <nav className={styles.nav}>
          {navItems.map((item) => (
            <div key={item.id} className={styles.navItem}>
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
          <CurrencySwitcher />
          <ThemeToggle />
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

      {mobileOpen && (
        <div className={styles.mobilePanel}>
          <div className={styles.mobileCredits}>
            <CreditsBadge />
            <CurrencySwitcher />
          </div>
          <nav className={styles.mobileNav}>
            {navItems.map((item) => (
              <div key={item.id}>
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
            {user ? (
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
        </div>
      )}
    </header>
  );
}
