"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Wrench, Clock, Sparkles, RefreshCw } from "lucide-react";
import { setMaintenance } from "@/lib/maintenanceStore";
import { Logo } from "@/components/shared/logo";
import { Card } from "@/components/ui/card";
import styles from "@/components/maintenance/maintenance-screen.module.scss";

const POLL_INTERVAL_MS = 15000;

// Used two ways: as the full-screen override the root layout swaps in the
// instant any API call reports maintenance mode (see maintenance-gate.jsx),
// and as the actual /maintenance route body a server component redirects to
// (see lib/backendClient.js). Either way it polls the public, unauthenticated
// status endpoint itself and reloads the moment maintenance mode ends —
// nobody should have to remember to manually refresh to get back in.
export function MaintenanceScreen({ message: initialMessage }) {
  const [message, setMessage] = useState(initialMessage || "");

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      try {
        const res = await fetch("/api/public/maintenance", { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (cancelled || !data) return;

        if (!data.enabled) {
          window.location.reload();
          return;
        }
        setMessage(data.message || "");
        setMaintenance({ active: true, message: data.message || "" });
      } catch {
        // Offline or the backend itself is down — just try again next tick.
      }
    }

    poll();
    const id = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  return (
    <div className={styles.wrapper}>
      <div aria-hidden className={styles.glow} />

      {/* Purely decorative — reinforces "we're actively working on it"
          rather than "the site broke", floating gently so the page doesn't
          read as a dead, static error screen. */}
      <motion.span
        aria-hidden
        className={styles.floatIconTopLeft}
        animate={{ y: [0, -10, 0], rotate: [0, -6, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        <Clock size={20} />
      </motion.span>
      <motion.span
        aria-hidden
        className={styles.floatIconBottomRight}
        animate={{ y: [0, 12, 0], rotate: [0, 8, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
      >
        <Sparkles size={18} />
      </motion.span>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
        className={styles.content}
      >
        <Logo className={styles.logo} />

        <div className={styles.iconStage}>
          <motion.span
            aria-hidden
            className={styles.ring}
            animate={{ scale: [1, 1.6], opacity: [0.5, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
          />
          <motion.span
            aria-hidden
            className={styles.ring}
            animate={{ scale: [1, 1.6], opacity: [0.5, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut", delay: 1.1 }}
          />
          <span className={styles.iconBadge}>
            <Wrench size={30} className={styles.icon} strokeWidth={2.25} />
          </span>
        </div>

        <Card glass className={styles.card}>
          <h1 className={styles.title}>We&apos;ll be right back</h1>
          <p className={styles.message}>
            {message || "We're currently performing scheduled maintenance. Please check back shortly."}
          </p>
          <div className={styles.statusRow}>
            <RefreshCw size={13} className={styles.statusIcon} />
            Checking automatically
          </div>
          <p className={styles.hint}>This page refreshes itself the moment we&apos;re back.</p>
        </Card>
      </motion.div>
    </div>
  );
}
