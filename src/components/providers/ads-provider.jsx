"use client";

import { createContext, useContext, useMemo } from "react";

const AdsContext = createContext(null);

const DEFAULT_ADS = {
  settings: { adsEnabled: false, publisherId: "", adBlockDetectionEnabled: false, adBlockMessage: "" },
  placements: [],
};

// Holds the ad settings + placement catalog fetched once, server-side, at
// the root layout (see app/layout.jsx) — same "fetch once, hand down via
// context" shape as BrandingProvider. Every <AdSlot>/<AdblockGate> reads
// from this instead of each doing its own fetch.
export function AdsProvider({ ads, children }) {
  const value = useMemo(() => {
    const resolved = ads || DEFAULT_ADS;
    const byKey = new Map(resolved.placements.map((p) => [p.key, p]));
    return {
      settings: resolved.settings,
      getPlacement: (key) => byKey.get(key) || null,
    };
  }, [ads]);

  return <AdsContext.Provider value={value}>{children}</AdsContext.Provider>;
}

export function useAds() {
  const ctx = useContext(AdsContext);
  if (!ctx) throw new Error("useAds must be used within AdsProvider");
  return ctx;
}
