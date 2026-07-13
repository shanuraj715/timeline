"use client";

import { motion } from "framer-motion";
import { Images, PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "@/components/timeline/stacked-card.module.scss";

export function StackedCard({ cover, count, onClick, favorite }) {
  const layers = Math.min(count - 1, 2);

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover="hover"
      whileTap={{ scale: 0.97 }}
      className={styles.card}
    >
      {Array.from({ length: layers }).map((_, i) => (
        <motion.span
          key={i}
          aria-hidden
          variants={{
            hover: { rotate: (i + 1) * (i % 2 === 0 ? 6 : -6), y: -(i + 1) * 3 },
          }}
          initial={{ rotate: (i + 1) * (i % 2 === 0 ? 3 : -3), y: 0 }}
          transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
          className={styles.layer}
        />
      ))}

      <motion.div
        variants={{ hover: { y: -2 } }}
        transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
        className={cn(styles.imageWrap, !cover && styles.imageWrapEmpty)}
      >
        {cover?.thumbnailUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover.thumbnailUrl} alt="" loading="lazy" className={styles.image} />
        )}

        {cover?.type === "video" && <PlayCircle size={32} className={styles.playIcon} />}

        {count > 1 && (
          <span className={styles.countBadge}>
            <Images size={10} /> {count}
          </span>
        )}

        {favorite && <span className={styles.favoriteDot} />}
      </motion.div>
    </motion.button>
  );
}
