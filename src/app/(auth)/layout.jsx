import { ParticleField } from "@/components/timeline/particle-field";
import styles from "./layout.module.scss";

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
