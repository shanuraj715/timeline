import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db/connect";
import { getCurrentUser, getTimelineAndMembership } from "@/lib/auth/guards";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserMenu } from "@/components/shared/user-menu";
import { TimelineView } from "@/components/timeline/timeline-view";
import Link from "next/link";
import { Settings } from "lucide-react";
import styles from "./page.module.scss";

export default async function TimelinePage({ params }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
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
            {(membership.role === "owner" || membership.role === "admin") && (
              <Link href={`/dashboard/timelines/${slug}`} className={styles.settingsLink}>
                <Settings size={16} />
              </Link>
            )}
            <ThemeToggle />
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
