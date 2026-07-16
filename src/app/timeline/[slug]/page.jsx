import { redirect } from "next/navigation";
import {
  getCurrentUserFromBackend,
  getTimelineAndMembershipFromBackend,
  getTimelineThemeFromBackend,
} from "@/lib/backendClient";
import { resolveActiveTheme } from "@/lib/theme/resolveActiveTheme";
import { nodeClipPath } from "@/lib/theme/nodeShapes";
import { edgeThickness, edgeFill } from "@/lib/theme/edgeStyles";
import { Logo } from "@/components/shared/logo";
import { SettingsMenu } from "@/components/shared/settings-menu";
import { UserMenu } from "@/components/shared/user-menu";
import { CreditsBadge } from "@/components/shared/credits-badge";
import { TimelineView } from "@/components/timeline/timeline-view";
import { ParticleField } from "@/components/timeline/particle-field";
import Link from "next/link";
import styles from "./page.module.scss";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { timeline } = await getTimelineAndMembershipFromBackend(slug);
  if (!timeline) return {};
  return { title: `${timeline.title} Timeline` };
}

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

  // Optional color overrides (node/edge/date-chip) are "" when the theme
  // designer left them unset — omitted here entirely rather than passed as
  // an empty string, so day-node.module.scss's var(--theme-x, fallback)
  // actually falls back to the app's default styling instead of resolving
  // to an invalid empty color.
  const themeStyle = activeTheme
    ? {
        "--theme-primary": activeTheme.colors.primary,
        "--theme-secondary": activeTheme.colors.secondary,
        "--theme-image": activeTheme.imageUrl ? `url(${activeTheme.imageUrl})` : "none",
        "--theme-image-position": activeTheme.imagePosition || "center",
        "--theme-overlay-opacity": (activeTheme.overlayOpacity ?? 60) / 100,
        ...(activeTheme.colors.node && { "--theme-node-color": activeTheme.colors.node }),
        ...(activeTheme.colors.edge && { "--theme-edge-color": activeTheme.colors.edge }),
        ...(activeTheme.colors.dateChipBackground && {
          "--theme-chip-bg": activeTheme.colors.dateChipBackground,
        }),
        ...(activeTheme.colors.dateChipText && { "--theme-chip-text": activeTheme.colors.dateChipText }),
        "--theme-node-clip-path": nodeClipPath(activeTheme.nodeShape),
        "--theme-node-border-width": `${activeTheme.nodeBorderWidth ?? 4}px`,
        "--theme-node-size": `${activeTheme.nodeSize ?? 8}px`,
        ...(activeTheme.colors.nodeBorder && { "--theme-node-border-color": activeTheme.colors.nodeBorder }),
        "--theme-wash-filter": activeTheme.glassEffect
          ? `blur(${activeTheme.glassBlur ?? 20}px) saturate(1.4)`
          : "none",
        "--theme-edge-thickness": edgeThickness(activeTheme.edgeStyle),
        ...(edgeFill(activeTheme.edgeStyle, "to right") && {
          "--theme-edge-fill-x": edgeFill(activeTheme.edgeStyle, "to right"),
        }),
        ...(edgeFill(activeTheme.edgeStyle, "to bottom") && {
          "--theme-edge-fill-y": edgeFill(activeTheme.edgeStyle, "to bottom"),
        }),
      }
    : undefined;

  return (
    <div className={styles.page} style={themeStyle}>
      {activeTheme && (
        <div className={styles.themeWash} data-overlay-style={activeTheme.overlayStyle || "gradient"} aria-hidden="true" />
      )}
      {activeTheme?.particleEffect && activeTheme.particleEffect !== "none" && (
        <ParticleField
          effect={activeTheme.particleEffect}
          count={activeTheme.particleCount}
          speed={activeTheme.particleSpeed ?? 1}
          minSize={activeTheme.particleMinSize ?? 14}
          maxSize={activeTheme.particleMaxSize ?? 34}
          interactive={activeTheme.particleInteractive ?? false}
          interactionStrength={activeTheme.particleInteractionStrength ?? 1}
        />
      )}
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
