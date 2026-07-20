"use client";

import { useEffect, useState } from "react";

// 3-tier version of useIsMobile.js's pattern, for ad-slot sizing rather
// than a binary layout toggle — matches the SCSS breakpoint system's `sm`
// (640px) / `lg` (1024px, see styles/_variables.scss). Returns `null` until
// mounted (not a guessed default) so <AdSlot> never briefly renders the
// wrong-sized box for a frame before flipping to the real one — for a
// two-state layout toggle that's a minor visual nit, but for an ad box
// changing size it's a visible flash, so this hook is deliberately more
// conservative than useIsMobile's.
const MOBILE_QUERY = "(max-width: 639px)";
const DESKTOP_QUERY = "(min-width: 1024px)";

export function useAdBreakpoint() {
  const [tier, setTier] = useState(null);

  useEffect(() => {
    const mobileMql = window.matchMedia(MOBILE_QUERY);
    const desktopMql = window.matchMedia(DESKTOP_QUERY);

    function resolve() {
      if (mobileMql.matches) return "mobile";
      if (desktopMql.matches) return "desktop";
      return "tablet";
    }

    setTier(resolve());
    const onChange = () => setTier(resolve());
    mobileMql.addEventListener("change", onChange);
    desktopMql.addEventListener("change", onChange);
    return () => {
      mobileMql.removeEventListener("change", onChange);
      desktopMql.removeEventListener("change", onChange);
    };
  }, []);

  return tier;
}
