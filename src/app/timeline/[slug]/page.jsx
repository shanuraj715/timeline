import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db/connect";
import { getCurrentUser, getTimelineAndMembership } from "@/lib/auth/guards";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserMenu } from "@/components/shared/user-menu";
import { TimelineView } from "@/components/timeline/timeline-view";
import Link from "next/link";
import { Settings } from "lucide-react";

export default async function TimelinePage({ params }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  await connectDB();
  const { timeline, membership } = await getTimelineAndMembership(slug, user._id);
  if (!timeline || !membership) redirect("/dashboard");

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-(--color-canvas) dark:bg-(--color-canvas-dark)">
      <header className="z-40 glass border-b border-black/5 dark:border-white/10">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <Link href="/dashboard" className="shrink-0">
              <Logo className="[&>span:last-child]:hidden sm:[&>span:last-child]:inline" />
            </Link>
            <span className="hidden text-(--color-ink-muted) dark:text-(--color-ink-muted-dark) sm:inline">/</span>
            <span className="truncate text-sm font-medium">{timeline.title}</span>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {(membership.role === "owner" || membership.role === "admin") && (
              <Link
                href={`/dashboard/timelines/${slug}`}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
              >
                <Settings className="h-4 w-4" />
              </Link>
            )}
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </header>
      <main className="flex-1 overflow-hidden">
        <TimelineView slug={slug} role={membership.role} />
      </main>
    </div>
  );
}
