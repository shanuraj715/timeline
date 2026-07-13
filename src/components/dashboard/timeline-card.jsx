"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Images, Settings, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import styles from "@/components/dashboard/timeline-card.module.scss";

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
      className={styles.card}
    >
      <Link href={`/timeline/${timeline.slug}`} className={styles.coverLink}>
        <div
          className={styles.cover}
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
              className={styles.coverImage}
            />
          )}
          <div className={styles.overlay} />
          <div className={styles.info}>
            <div>
              <h3 className={styles.title}>
                {timeline.title}
              </h3>
              <p className={styles.subtitle}>
                <Images size={12} /> {timeline.mediaCount} memories
              </p>
            </div>
          </div>
        </div>
      </Link>
      <div className={styles.footer}>
        <Badge variant="secondary" className={styles.roleBadge}>
          <Users size={12} /> {timeline.role}
        </Badge>
        {(timeline.role === "owner" || timeline.role === "admin") && (
          <Link
            href={`/dashboard/timelines/${timeline.slug}`}
            className={styles.manageLink}
          >
            <Settings size={14} /> Manage
          </Link>
        )}
      </div>
    </motion.div>
  );
}
