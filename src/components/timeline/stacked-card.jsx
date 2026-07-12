"use client";

import { motion } from "framer-motion";
import { Images, PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function StackedCard({ cover, count, onClick, favorite }) {
  const layers = Math.min(count - 1, 2);

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover="hover"
      whileTap={{ scale: 0.97 }}
      className="group relative flex h-28 w-28 items-center justify-center focus:outline-none"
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
          className="absolute inset-1 rounded-2xl border border-black/5 bg-(--color-surface) shadow-(--shadow-soft) dark:bg-(--color-surface-dark)"
        />
      ))}

      <motion.div
        variants={{ hover: { y: -2 } }}
        transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
        className={cn(
          "relative h-full w-full overflow-hidden rounded-2xl border border-black/5 shadow-(--shadow-lifted) dark:border-white/10",
          !cover && "bg-black/5 dark:bg-white/10"
        )}
      >
        {cover?.thumbnailUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover.thumbnailUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105"
          />
        )}

        {cover?.type === "video" && (
          <PlayCircle className="absolute inset-0 m-auto h-8 w-8 text-white drop-shadow" />
        )}

        {count > 1 && (
          <span className="absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded-full bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
            <Images className="h-2.5 w-2.5" /> {count}
          </span>
        )}

        {favorite && (
          <span className="absolute left-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-(--color-danger)" />
        )}
      </motion.div>
    </motion.button>
  );
}
