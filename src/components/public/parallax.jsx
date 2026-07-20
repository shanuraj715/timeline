"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

// A continuous, scroll-linked effect — unlike Reveal, this one keeps
// tracking scroll the whole time the element is near the viewport. Kept
// safe to do so by only ever touching `transform` (a single translateY),
// never backdrop-filter/blur — that recompute, not scroll-linking itself,
// was what made the homepage's ambient art slow (see
// homepage-scroll-art.jsx's perf notes). `transform` is GPU-composited, so
// this stays cheap even with several of these on one page.
export function Parallax({ children, className, range = 22 }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [range, -range]);

  return (
    <motion.div ref={ref} style={{ y }} className={className}>
      {children}
    </motion.div>
  );
}
