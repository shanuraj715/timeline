"use client";

import { motion } from "framer-motion";

// One-shot fade+rise on scroll-into-view (`viewport={{ once: true }}` — it
// never re-triggers or keeps tracking scroll position afterward), not a
// continuous/scroll-linked animation — deliberately avoids the pattern that
// made the homepage's ambient scroll art the main cost on that page (see
// components/public/homepage-scroll-art.jsx's perf notes). This is just a
// plain entrance transition, cheap enough to wrap several sections with.
export function Reveal({ children, delay = 0, y = 16, className }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px -10% 0px" }}
      transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
