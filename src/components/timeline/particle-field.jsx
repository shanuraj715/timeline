"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./particle-field.module.scss";

// Emoji glyphs, not custom SVG art — gives each effect distinct, colorful,
// recognizable particles for zero asset-authoring cost. Snow is the
// exception: real snow doesn't look like the ❄️ emoji (colorful, platform-
// dependent, reads more like a sticker than falling snow) so it renders as
// plain soft-white glowing dots instead — see renderMode below.
const GLYPHS = {
  sparkles: ["✨", "⭐", "🌟"],
  leaves: ["🍂", "🍁", "🍃"],
  hearts: ["💖", "💕", "❤️"],
  confetti: ["🎉", "🎊", "🎈"],
  gifts: ["🎁"],
};

// Per-effect motion character, hand-tuned rather than one generic
// straight-line fall — leaves tumble with a wide slow sway, snow drifts
// gently, confetti flutters fast, gifts drop more like a solid object with
// little sway. gravity/spin are in px/s and deg/s; the sim below Euler-
// integrates gravity + a sinusoidal "wind" term + (when interactive) a
// cursor/touch repulsion force each frame — not a full rigid-body engine
// (matter.js et al. would be a disproportionate dependency for decorative
// background glyphs), but the same gravity+wind+impulse approach real
// lightweight leaf/snow particle systems use. renderMode "dot" draws a
// plain glowing white circle (sized via width/height) instead of an emoji
// glyph (sized via font-size).
const MOTION = {
  sparkles: { gravity: 40, swayAmp: 22, swayFreq: 1.1, spin: 40, twinkle: true, renderMode: "glyph" },
  leaves: { gravity: 70, swayAmp: 55, swayFreq: 0.6, spin: 90, twinkle: false, renderMode: "glyph" },
  hearts: { gravity: 55, swayAmp: 32, swayFreq: 0.8, spin: 50, twinkle: false, renderMode: "glyph" },
  confetti: { gravity: 110, swayAmp: 42, swayFreq: 1.5, spin: 220, twinkle: false, renderMode: "glyph" },
  gifts: { gravity: 140, swayAmp: 12, swayFreq: 0.5, spin: 60, twinkle: false, renderMode: "glyph" },
  snow: { gravity: 35, swayAmp: 38, swayFreq: 0.45, spin: 25, twinkle: true, renderMode: "dot" },
};

// How far (px) a particle feels the cursor/touch point, and how hard it's
// pushed away at zero distance (falls off linearly to 0 at the radius) —
// both scaled by the theme's interactionStrength multiplier.
const POINTER_RADIUS = 140;
const POINTER_FORCE = 5200;

function reducedMotionPreferred() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** Renders nothing server-side / on first client render (avoids an SSR/client hydration mismatch from Math.random()) — particles populate a moment after mount, imperceptible for an ambient decorative effect. */
export function ParticleField({
  effect,
  count = 24,
  speed = 1,
  minSize = 14,
  maxSize = 34,
  interactive = false,
  interactionStrength = 1,
}) {
  const [meta, setMeta] = useState([]); // render-triggering: just {id, glyph} per particle
  const physicsRef = useRef([]); // continuously mutated each frame, never triggers a render
  const nodeRefs = useRef([]);
  // { x, y, active } in viewport coordinates — .field covers the full
  // viewport, so clientX/clientY need no offset translation.
  const pointerRef = useRef({ x: 0, y: 0, active: false });

  // (Re)builds the particle set whenever the effect/count actually change.
  useEffect(() => {
    const motion = MOTION[effect];
    if (!motion || effect === "none" || reducedMotionPreferred()) {
      setMeta([]);
      physicsRef.current = [];
      return;
    }
    const glyphs = GLYPHS[effect];
    const vh = window.innerHeight;
    const nextMeta = [];
    const nextPhysics = [];
    for (let i = 0; i < count; i++) {
      nextMeta.push({
        id: i,
        glyph: glyphs ? glyphs[Math.floor(Math.random() * glyphs.length)] : null,
        renderMode: motion.renderMode,
      });
      nextPhysics.push({
        depth: Math.random(), // 0 (far) .. 1 (near) — drives size/opacity/blur/fall-speed together
        x: Math.random() * window.innerWidth,
        y: -Math.random() * vh - 40,
        vx: 0, // px/s — accumulates pointer-repulsion impulses, decays back toward 0
        swayPhase: Math.random() * Math.PI * 2,
        rotation: Math.random() * 360,
        spinDir: Math.random() > 0.5 ? 1 : -1,
      });
    }
    physicsRef.current = nextPhysics;
    nodeRefs.current = [];
    setMeta(nextMeta);
  }, [effect, count]);

  // Tracks the cursor/touch point in viewport coordinates. Only wired up
  // while `interactive` is on, so non-interactive themes pay zero listener
  // cost.
  useEffect(() => {
    if (!interactive || meta.length === 0) return;

    function onMove(clientX, clientY) {
      pointerRef.current = { x: clientX, y: clientY, active: true };
    }
    function onMouseMove(e) {
      onMove(e.clientX, e.clientY);
    }
    function onTouchMove(e) {
      const touch = e.touches[0];
      if (touch) onMove(touch.clientX, touch.clientY);
    }
    function onLeave() {
      pointerRef.current.active = false;
    }

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onLeave);
    window.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onLeave);
      window.removeEventListener("mouseleave", onLeave);
    };
  }, [interactive, meta.length]);

  // Drives the fall via requestAnimationFrame, writing transform/opacity/
  // font-size directly to each node's style — mutating a ref instead of
  // React state so 24-60 particles animating at 60fps never triggers a
  // React re-render.
  useEffect(() => {
    if (meta.length === 0) return;
    const motion = MOTION[effect] || MOTION.sparkles;
    const sizeSpan = Math.max(0, maxSize - minSize);
    let frame;
    let last = performance.now();

    function tick(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const vh = window.innerHeight;
      const t = now / 1000;
      const pointer = pointerRef.current;

      physicsRef.current.forEach((p, i) => {
        const node = nodeRefs.current[i];
        if (!node) return;

        const fallSpeed = (motion.gravity + p.depth * motion.gravity * 0.6) * speed;
        p.y += fallSpeed * dt;
        p.rotation += p.spinDir * motion.spin * dt;

        if (interactive && pointer.active) {
          const radius = POINTER_RADIUS * interactionStrength;
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < radius && dist > 0.01) {
            const push = ((radius - dist) / radius) * POINTER_FORCE * interactionStrength;
            p.vx += (dx / dist) * push * dt;
            p.y += (dy / dist) * push * dt * 0.5; // lighter vertical push — mostly scatters sideways
          }
        }
        // Impulse decays back toward 0 (drag), so a scattered particle
        // settles back into its normal sway instead of drifting forever.
        p.vx *= Math.max(0, 1 - 4 * dt);
        p.x += p.vx * dt;

        if (p.y > vh + 60) {
          p.y = -60 - Math.random() * 80;
          p.x = Math.random() * window.innerWidth;
          p.vx = 0;
          p.swayPhase = Math.random() * Math.PI * 2;
        }

        const sway = Math.sin(t * motion.swayFreq + p.swayPhase) * motion.swayAmp;
        const baseSize = minSize + p.depth * sizeSpan;
        const opacity = motion.twinkle
          ? 0.35 + p.depth * 0.5 + Math.sin(t * 2 + p.swayPhase) * 0.15
          : 0.35 + p.depth * 0.65;
        const blur = (1 - p.depth) * 1.5;

        node.style.transform = `translate3d(${p.x + sway}px, ${p.y}px, 0) rotate(${p.rotation}deg)`;
        if (motion.renderMode === "dot") {
          node.style.width = `${baseSize}px`;
          node.style.height = `${baseSize}px`;
        } else {
          node.style.fontSize = `${baseSize}px`;
        }
        node.style.opacity = String(Math.max(0, Math.min(1, opacity)));
        node.style.filter = blur > 0.05 ? `blur(${blur}px)` : "none";
      });

      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [meta, effect, speed, minSize, maxSize, interactive, interactionStrength]);

  if (meta.length === 0) return null;

  return (
    <div className={styles.field} aria-hidden="true">
      {meta.map((p, i) => (
        <span
          key={p.id}
          ref={(el) => (nodeRefs.current[i] = el)}
          className={p.renderMode === "dot" ? `${styles.particle} ${styles.dot}` : styles.particle}
        >
          {p.renderMode === "dot" ? null : p.glyph}
        </span>
      ))}
    </div>
  );
}
