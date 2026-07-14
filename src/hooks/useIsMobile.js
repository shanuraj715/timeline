"use client";

import { useEffect, useState } from "react";

// Matches the SCSS breakpoint system's `sm` (640px, see styles/_variables.scss)
// — below it counts as "mobile" for layout decisions like the timeline's
// horizontal-vs-vertical orientation.
const QUERY = "(max-width: 639px)";

export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(QUERY);
    setIsMobile(mql.matches);
    const onChange = (e) => setIsMobile(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isMobile;
}
