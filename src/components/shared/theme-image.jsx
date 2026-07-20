import { cn } from "@/lib/utils";
import styles from "./theme-image.module.scss";

// Renders a light/dark image pair that switches with the app's manual
// data-theme toggle (see components/providers/theme-provider.jsx) — a
// `prefers-color-scheme` media query can't do this alone, since the toggle
// lets a visitor override the OS preference and only the data-theme
// attribute it sets reflects that override.
//
// No "use client" needed — purely presentational, safe to render from
// either a server or a client component.
export function ThemeImage({ lightSrc, darkSrc, alt = "", className, imgClassName, imgStyle }) {
  if (!lightSrc) return null;

  // No real dark variant (or it's identical to light) — a single plain
  // <img>, visible in both themes, avoids a second, wasted fetch for the
  // common case.
  if (!darkSrc || darkSrc === lightSrc) {
    return <img src={lightSrc} alt={alt} className={cn(imgClassName, className)} style={imgStyle} />;
  }

  return (
    <span className={cn(styles.pair, className)}>
      <img src={lightSrc} alt={alt} className={cn(styles.light, imgClassName)} style={imgStyle} />
      <img src={darkSrc} alt={alt} className={cn(styles.dark, imgClassName)} style={imgStyle} />
    </span>
  );
}
