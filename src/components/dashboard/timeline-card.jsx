"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Images, Settings, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const GRADIENTS = [
  "linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)",
  "linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)",
  "linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)",
  "linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)",
  "linear-gradient(135deg, #f6d365 0%, #fda085 100%)",
  "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)",
];

function gradientFor(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return GRADIENTS[hash % GRADIENTS.length];
}

export function TimelineCard({ timeline }) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
      className="group relative overflow-hidden rounded-(--radius-card) border border-black/5 dark:border-white/10 bg-(--color-surface) dark:bg-(--color-surface-dark) shadow-(--shadow-soft)"
    >
      <Link href={`/timeline/${timeline.slug}`} className="block">
        <div
          className="relative aspect-[16/10] w-full overflow-hidden"
          style={
            timeline.coverMedia?.thumbnailUrl
              ? undefined
              : { background: gradientFor(timeline.id) }
          }
        >
          {timeline.coverMedia?.thumbnailUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={timeline.coverMedia.thumbnailUrl}
              alt=""
              className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/0 to-black/0" />
          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
            <div>
              <h3 className="text-balance text-lg font-semibold text-white drop-shadow-sm">
                {timeline.title}
              </h3>
              <p className="flex items-center gap-1.5 text-xs text-white/85">
                <Images className="h-3 w-3" /> {timeline.mediaCount} memories
              </p>
            </div>
          </div>
        </div>
      </Link>
      <div className="flex items-center justify-between px-4 py-3">
        <Badge variant="secondary" className="capitalize">
          <Users className="h-3 w-3" /> {timeline.role}
        </Badge>
        {(timeline.role === "owner" || timeline.role === "admin") && (
          <Link
            href={`/dashboard/timelines/${timeline.slug}`}
            className="flex items-center gap-1 text-xs text-(--color-ink-muted) dark:text-(--color-ink-muted-dark) hover:text-(--color-ink) dark:hover:text-(--color-ink-dark)"
          >
            <Settings className="h-3.5 w-3.5" /> Manage
          </Link>
        )}
      </div>
    </motion.div>
  );
}
