import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import styles from "./public-header.module.scss";

export function PublicHeader({ navItems, user }) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.logoLink}>
          <Logo />
        </Link>
        <nav className={styles.nav}>
          {navItems.map((item) => (
            <div key={item.url} className={styles.navItem}>
              <Link href={item.url} target={item.openInNewTab ? "_blank" : undefined} className={styles.navLink}>
                {item.label}
              </Link>
              {item.children?.length > 0 && (
                <div className={styles.dropdown}>
                  {item.children.map((child) => (
                    <Link
                      key={child.url}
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
          <ThemeToggle />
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
      </div>
    </header>
  );
}
