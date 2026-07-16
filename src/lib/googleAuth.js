"use client";

// Mirrors lib/recaptcha.js's fetch-once-and-cache pattern, but exposed as a
// hook (not an imperative getter) since this drives whether a button
// renders at all, rather than being consumed at submit time.
import { useEffect, useState } from "react";
import { apiFetch } from "./apiClient";

let configPromise = null;

function getGoogleOAuthConfig() {
  if (!configPromise) {
    configPromise = apiFetch("/api/public/google-oauth").catch(() => ({ enabled: false, clientId: null }));
  }
  return configPromise;
}

/** True once the backend confirms Google sign-in is configured + enabled; false until then and if it's off. */
export function useGoogleSignInEnabled() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getGoogleOAuthConfig().then((config) => {
      if (!cancelled) setEnabled(Boolean(config.enabled));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return enabled;
}
