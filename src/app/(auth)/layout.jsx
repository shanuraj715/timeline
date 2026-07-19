import { ParticleField } from "@/components/timeline/particle-field";
import styles from "./layout.module.scss";

// Forces login/register/complete-profile to render per-request instead of
// being statically prerendered at build time. They otherwise have no
// dynamic data fetching of their own, so Next would happily cache one
// static HTML response and reuse it for every visitor — but middleware.js
// generates a fresh CSP nonce on every single request and stamps every
// inline script (Next's own RSC payload scripts, the root layout's
// theme-init script) with whatever nonce was live at *build* time. A
// cached response's baked-in nonce then never matches the fresh header the
// browser actually receives, so the browser's CSP blocks every inline
// script outright and React never hydrates — a totally blank page. Static
// generation and a per-request nonce are fundamentally incompatible; this
// opts out of the former so the latter actually works.
export const dynamic = "force-dynamic";

export default function AuthLayout({ children }) {
  return (
    <div className={styles.page}>
      <div aria-hidden className={styles.glow} />
      {/* Reuses the same particle system themed timelines use elsewhere —
          low count, non-interactive, purely decorative. ParticleField is
          `position: fixed` internally (z-index 5), so the form content
          below needs its own stacking context above that or the particles
          would render on top of the card. */}
      <ParticleField effect="sparkles" count={18} speed={0.6} minSize={10} maxSize={22} />
      <div className={styles.content}>{children}</div>
    </div>
  );
}
