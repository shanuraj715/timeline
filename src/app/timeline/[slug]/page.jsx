import { redirect } from "next/navigation";
import {
  getCurrentUserFromBackend,
  getTimelineAndMembershipFromBackend,
  getTimelineThemeFromBackend,
} from "@/lib/backendClient";
import { resolveActiveTheme } from "@/lib/theme/resolveActiveTheme";
import { Logo } from "@/components/shared/logo";
import { SettingsMenu } from "@/components/shared/settings-menu";
import { UserMenu } from "@/components/shared/user-menu";
import { CreditsBadge } from "@/components/shared/credits-badge";
import { TimelineView } from "@/components/timeline/timeline-view";
import Link from "next/link";
import styles from "./page.module.scss";

export default async function TimelinePage({ params }) {
  const { slug } = await params;
  const user = await getCurrentUserFromBackend();
  if (!user) redirect("/login");

  const [{ timeline, membership }, themeState] = await Promise.all([
    getTimelineAndMembershipFromBackend(slug),
    getTimelineThemeFromBackend(slug),
  ]);
  if (!timeline || !membership) redirect("/dashboard");

  const activeTheme = resolveActiveTheme(themeState.baseTheme, themeState.overrides, new Date());

  return (
    <div
      className={styles.page}
      style={
        activeTheme
          ? {
              "--theme-primary": activeTheme.colors.primary,
              "--theme-secondary": activeTheme.colors.secondary,
              "--theme-image": activeTheme.imageUrl ? `url(${activeTheme.imageUrl})` : "none",
            }
          : undefined
      }
    >
      {activeTheme && <div className={styles.themeWash} aria-hidden="true" />}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.left}>
            <Link href="/dashboard" className={styles.logoLink}>
              <Logo className={styles.logoLabel} />
            </Link>
            <span className={styles.separator}>/</span>
            <span className={styles.timelineTitle}>{timeline.title}</span>
          </div>
          <div className={styles.right}>
            <CreditsBadge />
            <SettingsMenu slug={slug} role={membership.role} />
            <UserMenu />
          </div>
        </div>
      </header>
      <main className={styles.main}>
        <TimelineView slug={slug} role={membership.role} themeState={themeState} />
      </main>
    </div>
  );
}
