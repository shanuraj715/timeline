"use client";

import { useEffect, useState } from "react";
import { RotateCcw, ShieldAlert } from "lucide-react";
import { useAds } from "@/components/providers/ads-provider";
import styles from "./adblock-gate.module.scss";

const CHECK_DELAY_MS = 150;
const SCRIPT_PROBE_TIMEOUT_MS = 1200;

// Bait-element technique: an off-screen (not display:none — some blockers
// only act on an element that would otherwise take up layout space) div
// styled/classed like a typical ad container. Ad-blocklist filter rules
// (EasyList and similar) target these class/id patterns almost universally,
// so if it gets hidden or removed shortly after being added to the DOM,
// something on this browser is actively blocking ad-shaped content.
function checkBaitElement() {
  return new Promise((resolve) => {
    const bait = document.createElement("div");
    bait.className = "adsbox ad-banner ad-placement adsbygoogle";
    bait.setAttribute("aria-hidden", "true");
    Object.assign(bait.style, { position: "absolute", left: "-9999px", top: "0", height: "1px", width: "1px" });
    document.body.appendChild(bait);

    setTimeout(() => {
      const blocked = !document.body.contains(bait) || bait.offsetHeight === 0 || bait.offsetParent === null;
      if (document.body.contains(bait)) document.body.removeChild(bait);
      resolve(blocked);
    }, CHECK_DELAY_MS);
  });
}

// Second, independent signal: many blockers filter by request URL rather
// than (or in addition to) hiding DOM elements — this catches those by
// attempting to load the real AdSense script and treating a network-level
// failure as also-blocked. A generous timeout falls back to "not blocked"
// so a slow connection is never misreported as an adblocker.
function checkScriptProbe() {
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";
    script.async = true;
    let settled = false;
    const finish = (blocked) => {
      if (settled) return;
      settled = true;
      script.remove();
      resolve(blocked);
    };
    script.onload = () => finish(false);
    script.onerror = () => finish(true);
    document.head.appendChild(script);
    setTimeout(() => finish(false), SCRIPT_PROBE_TIMEOUT_MS);
  });
}

/**
 * Wrap any ad-bearing page's content in this — see ad-slot.jsx's placement
 * table for which pages that is. NOT applied site-wide on purpose: a page
 * with no ad on it should never show this, even if an adblocker is active.
 * Gated by admin panel → Ads → adBlockDetectionEnabled; when that's off,
 * always renders children with no check at all.
 *
 * `children` are always rendered underneath — never swapped out for `null`
 * while the check runs. Detection is inherently client-only (it depends on
 * the browser's own extensions), so gating the real content behind it would
 * mean the server-rendered HTML never contains actual page content, which
 * both breaks SEO crawlers (this app explicitly opts the homepage back into
 * indexing, see app/(public)/page.jsx's generateMetadata) and causes a
 * flash of blank page for every legitimate visitor. Instead, a detected
 * adblocker overlays a full-screen, non-dismissable panel on top shortly
 * after mount — in practice indistinguishable from "the site didn't open"
 * for anyone who actually has one, without sacrificing SSR content for
 * everyone else.
 */
export function AdblockGate({ children }) {
  const { settings } = useAds();
  const [blocked, setBlocked] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    if (!settings.adBlockDetectionEnabled) return;
    let cancelled = false;
    Promise.all([checkBaitElement(), checkScriptProbe()]).then(([baitBlocked, scriptBlocked]) => {
      if (!cancelled) setBlocked(baitBlocked || scriptBlocked);
    });
    return () => {
      cancelled = true;
    };
  }, [settings.adBlockDetectionEnabled, retryToken]);

  return (
    <>
      {children}
      {blocked && (
        <div className={styles.overlay} role="alertdialog" aria-modal="true" aria-labelledby="adblock-gate-title">
          <div className={styles.panel}>
            <span className={styles.icon}>
              <ShieldAlert size={28} />
            </span>
            <h1 id="adblock-gate-title" className={styles.title}>
              Ad blocker detected
            </h1>
            <p className={styles.message}>{settings.adBlockMessage}</p>
            <button type="button" className={styles.retryButton} onClick={() => setRetryToken((t) => t + 1)}>
              <RotateCcw size={16} />
              Try again
            </button>
          </div>
        </div>
      )}
    </>
  );
}
