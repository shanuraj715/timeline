"use client";

import Script from "next/script";
import { useAds } from "@/components/providers/ads-provider";

// Loads Google's AdSense script exactly once, globally — every <AdSlot>
// (see ad-slot.jsx) just pushes to the shared `window.adsbygoogle` queue
// this script creates, rather than each one loading its own copy. Renders
// nothing (not even a placeholder) when ads are off or no publisherId is
// configured, matching AdSlot's own "render nothing" behavior in that case.
export function AdsenseLoader() {
  const { settings } = useAds();
  if (!settings.adsEnabled || !settings.publisherId) return null;

  return (
    <Script
      id="adsbygoogle-loader"
      strategy="afterInteractive"
      async
      crossOrigin="anonymous"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(settings.publisherId)}`}
    />
  );
}
