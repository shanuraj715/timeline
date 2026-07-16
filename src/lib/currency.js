"use client";

// Mirrors googleAuth.js's fetch-once-and-cache pattern for public config.
import { createContext, useContext, useEffect, useState } from "react";
import { apiFetch } from "./apiClient";

const CURRENCY_COOKIE = "tl_currency";

let configPromise = null;
function getCurrencyConfig() {
  if (!configPromise) {
    configPromise = apiFetch("/api/public/currencies").catch(() => ({ currencies: [], detected: null }));
  }
  return configPromise;
}

function readCookie(name) {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function writeCookie(name, value) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
}

const CurrencyContext = createContext({
  currency: null,
  currencies: [],
  setCurrency: () => {},
  loading: true,
});

export function CurrencyProvider({ children }) {
  const [currencies, setCurrencies] = useState([]);
  const [currency, setCurrencyState] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getCurrencyConfig().then((config) => {
      if (cancelled) return;
      const list = config.currencies || [];
      setCurrencies(list);

      // Resolution order: a manual override from a previous visit -> the
      // server's IP-detected currency -> whatever came back first.
      const override = readCookie(CURRENCY_COOKIE);
      const resolved =
        (override && list.some((c) => c.code === override) && override) ||
        (list.some((c) => c.code === config.detected) && config.detected) ||
        list[0]?.code ||
        null;

      setCurrencyState(resolved);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function setCurrency(code) {
    setCurrencyState(code);
    writeCookie(CURRENCY_COOKIE, code);
  }

  return (
    <CurrencyContext.Provider value={{ currency, currencies, setCurrency, loading }}>
      {children}
    </CurrencyContext.Provider>
  );
}

/** { currency, currencies, setCurrency, loading } — active ISO code, the enabled list, a setter that persists the choice, and whether detection has resolved yet. */
export function useCurrency() {
  return useContext(CurrencyContext);
}
