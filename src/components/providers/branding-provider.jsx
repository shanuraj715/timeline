"use client";

import { createContext, useContext } from "react";

const BrandingContext = createContext(null);

const DEFAULT_BRANDING = {
  siteName: "Timeline",
  logoMode: "text",
  logoImageLight: "",
  logoImageDark: "",
  logoImageHeight: 32,
  footerTagline: "A private, timeless home for your family's photos and videos.",
  footerLogoMode: "text",
  footerLogoImageLight: "",
  footerLogoImageDark: "",
  footerLogoImageHeight: 32,
  footerAlign: "left",
};

// Holds the branding doc fetched once, server-side, at the root layout
// (see app/layout.jsx) — unlike ThemeProvider (light/dark mode), this has
// no client-side state of its own to manage, just a static value handed
// down so every consumer (see components/shared/logo.jsx) doesn't need to
// re-fetch or have it threaded through props at each of its ~10 call sites.
export function BrandingProvider({ branding, children }) {
  return <BrandingContext.Provider value={branding || DEFAULT_BRANDING}>{children}</BrandingContext.Provider>;
}

export function useBranding() {
  const ctx = useContext(BrandingContext);
  return ctx || DEFAULT_BRANDING;
}
