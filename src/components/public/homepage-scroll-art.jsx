"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useInView, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { Camera, Clock, Heart, Image as ImageIcon, MapPin, Sparkles } from "lucide-react";
import styles from "./homepage-scroll-art.module.scss";

// Points for the connecting thread, in the SVG's own coordinate space
// (x: 0–100, y: 0–VIEW_HEIGHT). .track stretches this box across its own
// (oversized, see TRACK_SCALE below) height via preserveAspectRatio="none",
// so `y` here is really "how far down the track" in disguise — spacing
// points by fraction of VIEW_HEIGHT keeps them proportionally placed no
// matter how tall the admin-configured homepage ends up being. `Icon: null`
// marks a shape-only point — it bends the curve but has no glass node
// rendered on it. `depth` (icon points only) is a unitless parallax
// intensity/direction (sign = which way the node drifts relative to the
// shared track), not a pixel value.
//
// Desktop is wide relative to its height, so a gentle swing between two
// x-extremes every ~170–190 height-units already reads as a clear curve.
// Mobile is the opposite — narrow and very tall — so the exact same handful
// of gentle swings, stretched non-uniformly to fill that shape, collapses
// into what looks like a nearly-straight vertical line with barely visible
// bends. MOBILE_POINTS compensates by holding each icon's side for one
// extra beat (a same-x point right after it) before cutting hard to the
// next icon's opposite side — roughly doubling how many direction changes
// happen over the same total height, so it reads as an actual zigzag
// instead of a wobbly vertical line.
const DESKTOP_POINTS = [
  { x: 12, y: 60, Icon: Camera, depth: 0.5 },
  { x: 84, y: 230, Icon: Heart, depth: -0.8 },
  { x: 16, y: 420, Icon: ImageIcon, depth: 1 },
  { x: 82, y: 610, Icon: Clock, depth: -0.6 },
  { x: 18, y: 800, Icon: Sparkles, depth: 0.9 },
  { x: 80, y: 960, Icon: MapPin, depth: -0.45 },
];

const MOBILE_POINTS = [
  { x: 16, y: 55, Icon: Camera, depth: 0.5 },
  { x: 16, y: 130, Icon: null },
  { x: 86, y: 210, Icon: Heart, depth: -0.8 },
  { x: 86, y: 300, Icon: null },
  { x: 14, y: 380, Icon: ImageIcon, depth: 1 },
  { x: 14, y: 465, Icon: null },
  { x: 84, y: 545, Icon: Clock, depth: -0.6 },
  { x: 84, y: 630, Icon: null },
  { x: 16, y: 710, Icon: Sparkles, depth: 0.9 },
  { x: 16, y: 795, Icon: null },
  { x: 82, y: 875, Icon: MapPin, depth: -0.45 },
];

// Matches this project's `sm` breakpoint (styles/_variables.scss) — below
// it is where the homepage's own sections stack into the tall, narrow
// layout MOBILE_POINTS is tuned for.
const MOBILE_QUERY = "(max-width: 639px)";

// Small ambient twinkles scattered near the thread — plain SVG circles, not
// tied to scroll at all, just a continuous native-SVG animation so the
// piece never reads as static between scroll events.
const SPARKLES = [
  { x: 34, y: 140, r: 1.4, delay: 0 },
  { x: 62, y: 320, r: 1.1, delay: 0.6 },
  { x: 40, y: 500, r: 1.6, delay: 1.3 },
  { x: 68, y: 700, r: 1.2, delay: 0.3 },
  { x: 46, y: 890, r: 1.5, delay: 1 },
];

// Catmull-Rom through all points, converted to cubic Bezier segments, so
// the thread reads as one continuous, organic curve rather than sharp
// joints between straight lines.
function threadPath(points) {
  const d = [`M ${points[0].x} ${points[0].y}`];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d.push(`C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`);
  }
  return d.join(" ");
}

function useIsMobile() {
  // Starts false (desktop) on both the server render and the client's first
  // render so hydration always matches — matchMedia only exists in the
  // browser, so checking it any earlier would desync the two. It flips to
  // the real value right after mount instead.
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    setIsMobile(mq.matches);
    const handler = (e) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return isMobile;
}

// How much taller the moving .track is than its viewport-height-matched
// .wrap — the slack this creates is what gives the layer somewhere to move
// *within* while still fully covering .wrap at both scroll extremes. 1.4 =
// track is 40% taller than the page.
const TRACK_SCALE = 1.4;
// translateY is a % of the *track's own* height (CSS convention), so the
// pixel shift needed to cover the (TRACK_SCALE - 1) overflow has to be
// re-expressed as a fraction of TRACK_SCALE itself, not of 1.
const TRACK_SHIFT_PERCENT = ((TRACK_SCALE - 1) / TRACK_SCALE) * 100;

// Full-page decorative layer: a hand-drawn thread that draws itself in as
// the visitor scrolls (scroll-linked, not time-linked) and the whole
// track drifts at a slower rate than the page itself (classic parallax —
// see TRACK_SCALE), with glass "memory" nodes along it that fade/scale in
// on first view and drift at their own additional rate, plus a couple of
// always-on native-SVG animations (a flowing dash along the guide line and
// a handful of twinkling sparkles) so the piece keeps moving between
// scroll events, not just during them.
//
// Perf notes (this component is the main cost center on the homepage):
// - The glow along the thread is a separate, fully static path (.guideGlow)
//   rather than a `filter: drop-shadow` on the scroll-animated .drawn path.
//   A drop-shadow recomputes over the element's whole (page-tall) bounding
//   box on every geometry change — tying it to a value that changes on
//   every scroll/spring tick was the single biggest jank source. A static
//   path's blur is rasterized once and then just reused.
// - Each node's ambient CSS animations (float + glow pulse) only run while
//   that node is actually in view (see useInView below) — at most 1-2 of
//   the 6 nodes are ever on-screen at once on a page this tall, so the
//   other 4-5 no longer burn GPU time animating a `backdrop-filter` no one
//   can see.
export function HomepageScrollArt() {
  const reduceMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const { scrollYProgress } = useScroll();
  // Tightened from the initial pass (was stiffness:55/damping:20) so the
  // spring settles noticeably faster once the user stops scrolling — every
  // extra tick it runs re-renders the track, the path, and all 6 nodes.
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 26, mass: 0.35 });

  const trackY = useTransform(progress, [0, 1], ["0%", `-${TRACK_SHIFT_PERCENT}%`]);

  const points = isMobile ? MOBILE_POINTS : DESKTOP_POINTS;
  const { pathD, viewHeight, iconPoints } = useMemo(() => {
    return {
      pathD: threadPath(points),
      viewHeight: points[points.length - 1].y + 140,
      iconPoints: points.filter((p) => p.Icon),
    };
    // `points` is a top-level constant array swapped by identity (DESKTOP_POINTS
    // vs MOBILE_POINTS), not a fresh array each render, so isMobile alone is
    // the correct dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile]);

  return (
    <div className={styles.wrap} aria-hidden="true">
      <motion.div className={styles.track} style={{ y: reduceMotion ? "0%" : trackY }}>
        <svg className={styles.svg} viewBox={`0 0 100 ${viewHeight}`} preserveAspectRatio="none" fill="none">
          <defs>
            <linearGradient id="scrollArtStroke" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.1" />
              <stop offset="45%" stopColor="var(--color-accent)" stopOpacity="0.9" />
              <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0.3" />
            </linearGradient>
          </defs>

          {/* Static glow, drawn once — see perf note above. Sits behind
              everything else. */}
          <path d={pathD} className={styles.guideGlow} vectorEffect="non-scaling-stroke" />

          {/* Faint full-length guide, always visible — the route ahead is
              legible before the drawn thread scrolls into reach — with a
              continuously flowing dash pattern (native SVG/CSS animation,
              not scroll-linked) running along it. */}
          <path d={pathD} className={styles.guide} vectorEffect="non-scaling-stroke" />
          {!reduceMotion && <path d={pathD} className={styles.flow} vectorEffect="non-scaling-stroke" />}

          {/* Solid gradient thread — its length is tied to scroll progress,
              so it "grows" down the page as the visitor scrolls. No filter
              on this one (see perf note above) — just a stroked path. */}
          <motion.path
            d={pathD}
            className={styles.drawn}
            vectorEffect="non-scaling-stroke"
            style={{ pathLength: reduceMotion ? 1 : progress }}
          />

          {!reduceMotion &&
            SPARKLES.map((s, i) => (
              <circle
                key={i}
                cx={s.x}
                cy={s.y}
                r={s.r}
                className={styles.sparkle}
                style={{ animationDelay: `${s.delay}s` }}
              />
            ))}
        </svg>

        {iconPoints.map((point, index) => (
          <ScrollNode key={index} point={point} index={index} progress={progress} viewHeight={viewHeight} reduceMotion={reduceMotion} />
        ))}
      </motion.div>
    </div>
  );
}

function ScrollNode({ point, index, progress, viewHeight, reduceMotion }) {
  // Bounded, page-length-independent parallax on top of the shared track
  // drift above — driven by scroll *progress* (0→1 across the whole
  // document) rather than raw scrollY px, so this extra layer of motion
  // stays a subtle ±~140px regardless of how tall the homepage is.
  const y = useTransform(progress, [0, 1], [0, point.depth * 140]);
  const Icon = point.Icon;

  const ref = useRef(null);
  // Generous margin so the ambient float/glow animation spins up just
  // *before* the node scrolls into frame (avoiding a visible "cold start")
  // rather than the instant it crosses the edge.
  const inView = useInView(ref, { margin: "20% 0px 20% 0px" });

  return (
    <motion.div
      ref={ref}
      className={styles.node}
      data-animate={!reduceMotion && inView ? "true" : undefined}
      style={{ left: `${point.x}%`, top: `${(point.y / viewHeight) * 100}%`, y: reduceMotion ? 0 : y }}
      initial={reduceMotion ? false : { opacity: 0, scale: 0.6 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, margin: "-10% 0px -10% 0px" }}
      transition={{ duration: 0.6, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
    >
      <span className={styles.nodeGlow} />
      <span className={styles.nodeInner} style={{ animationDelay: `${index * -1.3}s` }}>
        <Icon size={18} className={styles.nodeIcon} />
      </span>
    </motion.div>
  );
}
