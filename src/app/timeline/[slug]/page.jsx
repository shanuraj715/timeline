import { redirect } from "next/navigation";
import { getCurrentUserFromBackend, getTimelineAndMembershipFromBackend } from "@/lib/backendClient";
import { Logo } from "@/components/shared/logo";
import { SettingsMenu } from "@/components/shared/settings-menu";
import { UserMenu } from "@/components/shared/user-menu";
import { TimelineView } from "@/components/timeline/timeline-view";
import Link from "next/link";
import styles from "./page.module.scss";

export default async function TimelinePage({ params }) {
  const { slug } = await params;
  const user = await getCurrentUserFromBackend();
  if (!user) redirect("/login");

  const { timeline, membership } = await getTimelineAndMembershipFromBackend(slug);
  if (!timeline || !membership) redirect("/dashboard");

  return (
    <div className={styles.page}>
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
            <SettingsMenu slug={slug} role={membership.role} />
            <UserMenu />
          </div>
        </div>
      </header>
      <main className={styles.main}>
        <TimelineView slug={slug} role={membership.role} />
      </main>
    </div>
  );
}
