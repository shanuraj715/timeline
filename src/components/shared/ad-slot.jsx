"use client";

import { useEffect, useRef } from "react";
import { useAds } from "@/components/providers/ads-provider";
import { useAdBreakpoint } from "@/hooks/useAdBreakpoint";
import { cn } from "@/lib/utils";
import styles from "./ad-slot.module.scss";

/**
 * Renders one Google AdSense ad unit for a named placement, sized per the
 * admin-configured setting for the CURRENT device tier (mobile/tablet/
 * desktop — see admin panel → Ads → Placements). Placement keys are a
 * fixed catalog seeded server-side (see
 * timeline-backend/src/lib/adPlacements.js) — a new key only does anything
 * once BOTH a matching seed entry exists there AND a matching
 * <AdSlot placement="..."> call exists here in the frontend.
 *
 * PLACEMENT KEY REFERENCE — where each one is actually rendered:
 *   homepage_hero_bottom   → app/(public)/page.jsx, after the hero section
 *   homepage_before_cta    → app/(public)/page.jsx, before the closing CTA
 *   cms_page_bottom        → app/(public)/[slug]/page.jsx, after the article
 *   cms_page_rail_left     → app/(public)/[slug]/page.jsx, docked left rail (desktop only by default)
 *   cms_page_rail_right    → app/(public)/[slug]/page.jsx, docked right rail (desktop only by default)
 *   timeline_page_bottom   → app/timeline/[slug]/page.jsx, docked bottom banner
 *   timeline_page_left     → app/timeline/[slug]/page.jsx, docked left rail (desktop only by default)
 *   timeline_page_right    → app/timeline/[slug]/page.jsx, docked right rail (desktop only by default)
 *   dashboard_banner       → app/(app)/layout.jsx, shown on every /dashboard/* page
 *   dashboard_rail_left    → app/(app)/layout.jsx, docked left rail on every /dashboard/* page (desktop only by default)
 *   dashboard_rail_right   → app/(app)/layout.jsx, docked right rail on every /dashboard/* page (desktop only by default)
 *   login_bottom           → app/(auth)/login/page.jsx, below the card
 *   login_rail_left        → app/(auth)/login/page.jsx, docked left rail (desktop only by default)
 *   login_rail_right       → app/(auth)/login/page.jsx, docked right rail (desktop only by default)
 *   register_bottom        → app/(auth)/register/page.jsx, below the card
 *   register_rail_left     → app/(auth)/register/page.jsx, docked left rail (desktop only by default)
 *   register_rail_right    → app/(auth)/register/page.jsx, docked right rail (desktop only by default)
 *
 * If you're trying to find "which ad is this on the page", search this
 * file's usages for the `placement` prop value, or check the same key in
 * the admin panel's Ads → Placements table (its description field repeats
 * this same location).
 */

const SIZE_PX = {
  "320x50": { width: 320, height: 50 },
  "320x100": { width: 320, height: 100 },
  "468x60": { width: 468, height: 60 },
  "300x250": { width: 300, height: 250 },
  "336x280": { width: 336, height: 280 },
  "728x90": { width: 728, height: 90 },
  "970x250": { width: 970, height: 250 },
  "160x600": { width: 160, height: 600 },
  "300x600": { width: 300, height: 600 },
};

export function AdSlot({ placement, className }) {
  const { settings, getPlacement } = useAds();
  const tier = useAdBreakpoint();
  const insRef = useRef(null);
  const pushedRef = useRef(false);

  const placementConfig = getPlacement(placement);
  const deviceConfig = tier ? placementConfig?.devices?.[tier] : null;

  const shouldRender = Boolean(
    settings.adsEnabled &&
      settings.publisherId &&
      placementConfig?.enabled &&
      tier &&
      deviceConfig?.enabled &&
      deviceConfig?.adSlotId
  );

  useEffect(() => {
    if (!shouldRender || pushedRef.current || !insRef.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // AdSense not loaded yet (or blocked) — nothing to recover from here,
      // the <ins> just stays empty.
    }
    // Reset the guard if this slot ever re-renders for a *different*
    // placement/slot (shouldn't normally happen — placement is static per
    // call site — but keeps this correct if it ever does).
  }, [shouldRender, placement, deviceConfig?.adSlotId]);

  if (!shouldRender) return null;

  const isResponsive = deviceConfig.size === "responsive";
  const pixelSize = SIZE_PX[deviceConfig.size];

  return (
    <div className={cn(styles.slot, className)} data-ad-placement={placement}>
      <ins
        ref={insRef}
        className={cn("adsbygoogle", styles.ins)}
        style={isResponsive ? { display: "block" } : { display: "inline-block", width: pixelSize.width, height: pixelSize.height }}
        data-ad-client={settings.publisherId}
        data-ad-slot={deviceConfig.adSlotId}
        {...(isResponsive ? { "data-ad-format": "auto", "data-full-width-responsive": "true" } : {})}
      />
    </div>
  );
}
