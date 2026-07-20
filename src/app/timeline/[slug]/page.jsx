import { redirect } from "next/navigation";
import {
  getCurrentUserFromBackend,
  getTimelineAndMembershipFromBackend,
  getTimelineThemeFromBackend,
  getPublicNav,
} from "@/lib/backendClient";
import { resolveActiveTheme } from "@/lib/theme/resolveActiveTheme";
import { nodeClipPath } from "@/lib/theme/nodeShapes";
import { edgeThickness, edgeFill } from "@/lib/theme/edgeStyles";
import { TimelinePageHeader } from "@/components/timeline/timeline-page-header";
import { TimelineView } from "@/components/timeline/timeline-view";
import { ParticleField } from "@/components/timeline/particle-field";
import { AdSlot } from "@/components/shared/ad-slot";
import { AdblockGate } from "@/components/shared/adblock-gate";
import styles from "./page.module.scss";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { timeline } = await getTimelineAndMembershipFromBackend(slug);
  if (!timeline) return {};
  return { title: `${timeline.title} Timeline` };
}

export default async function TimelinePage({ params }) {
  const { slug } = await params;

  // No unconditional login redirect here — a Public timeline with guest
  // viewing enabled (see routes/timelines.js's resolveTimelineViewAccess)
  // is reachable by a fully anonymous visitor. `user` and the
  // timeline/membership fetch below run in parallel and the backend makes
  // the real access decision either way; this page just reacts to it.
  const [user, { timeline, membership }, themeState, navItems] = await Promise.all([
    getCurrentUserFromBackend(),
    getTimelineAndMembershipFromBackend(slug),
    getTimelineThemeFromBackend(slug),
    getPublicNav(),
  ]);

  if (!timeline || !membership) {
    // Anonymous and denied: logging in might actually grant access (a
    // Public timeline with guest viewing off, or any account being enough
    // once it's Public) — send them to log in and come straight back.
    // Already logged in and still denied (Private, or Shared without
    // membership): there's nothing logging in again would change, same as
    // today's behavior.
    if (!user) redirect(`/login?next=${encodeURIComponent(`/timeline/${slug}`)}`);
    redirect("/dashboard");
  }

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
        "--theme-image-dark": activeTheme.imageUrlDark ? `url(${activeTheme.imageUrlDark})` : "none",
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
    <AdblockGate>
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
        <TimelinePageHeader navItems={navItems} user={user} timeline={timeline} slug={slug} role={membership.role} />
        <main className={styles.main}>
          <TimelineView slug={slug} role={membership.role} themeState={themeState} />
        </main>

        {/* AD: timeline_page_left — docked to the left edge, desktop-only
            by default (see components/shared/ad-slot.jsx). */}
        <AdSlot placement="timeline_page_left" className={styles.adRailLeft} />
        {/* AD: timeline_page_right — same, right edge. */}
        <AdSlot placement="timeline_page_right" className={styles.adRailRight} />
        {/* AD: timeline_page_bottom — docked banner, all devices. */}
        <AdSlot placement="timeline_page_bottom" className={styles.adBottom} />
      </div>
    </AdblockGate>
  );
}
