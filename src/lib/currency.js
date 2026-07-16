"use client";

// Mirrors googleAuth.js's fetch-once-and-cache pattern for public config.
import { createContext, useContext, useEffect, useState } from "react";
import { apiFetch } from "./apiClient";

let configPromise = null;
function getCurrencyConfig() {
  if (!configPromise) {
    configPromise = apiFetch("/api/public/currencies").catch(() => ({ currencies: [], detected: null }));
  }
  return configPromise;
}

const CurrencyContext = createContext({ currency: null, loading: true });

// IP-detected only — no manual override. There used to be a currency
// switcher + a `tl_currency` cookie a visitor's pick would stick to
// forever, but a sticky manual choice can permanently disagree with
// where someone's actually buying from (most visibly: it never
// re-detects once set, even after switching networks/locations), which
// is worse than just always trusting fresh detection on every visit.
export function CurrencyProvider({ children }) {
  const [currency, setCurrency] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Clears out any leftover cookie from before the switcher was removed
    // — inert now that nothing reads it, but no reason to leave stale
    // data sitting in a visitor's browser.
    document.cookie = "tl_currency=; path=/; max-age=0";

    let cancelled = false;
    getCurrencyConfig().then((config) => {
      if (cancelled) return;
      setCurrency(config.detected || config.currencies?.[0]?.code || null);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return <CurrencyContext.Provider value={{ currency, loading }}>{children}</CurrencyContext.Provider>;
}

/** { currency, loading } — the visitor's IP-detected ISO currency code, and whether detection has resolved yet. */
export function useCurrency() {
  return useContext(CurrencyContext);
}
