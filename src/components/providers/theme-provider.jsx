"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

const ThemeContext = createContext(null);

const STORAGE_KEY = "timeline-theme";

function systemPrefersDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Resolves a stored preference ("light" | "dark" | "system") to a concrete "light" | "dark". */
function resolveTheme(preference) {
  return preference === "system" ? (systemPrefersDark() ? "dark" : "light") : preference;
}

export function ThemeProvider({ children }) {
  // `theme` is the user's preference (may be "system"); the resolved
  // light/dark value is always what's written to the data-theme attribute
  // that drives Tailwind's dark: variant (see globals.css's @custom-variant)
  // — "system" itself is never a valid attribute value.
  const [theme, setTheme] = useState("system");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") {
      setTheme(stored);
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", resolveTheme(theme));
    window.localStorage.setItem(STORAGE_KEY, theme);

    if (theme !== "system") return undefined;

    // Keep following the OS preference live while "system" is selected.
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => document.documentElement.setAttribute("data-theme", resolveTheme("system"));
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme]);

  const value = useMemo(() => ({ theme, setTheme }), [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
