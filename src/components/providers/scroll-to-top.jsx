"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Next.js's own scroll-to-top-on-navigation doesn't reliably win here — the
// dashboard's ad slots and layout reflow mid-navigation can leave the
// browser holding the previous page's scroll offset. Keyed on pathname only
// (not search params), so filtering/pagination via query string on the same
// page never gets yanked back to the top, only an actual page change does.
export function ScrollToTop() {
  const pathname = usePathname();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
