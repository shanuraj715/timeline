"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import styles from "./payment-result-dialog.module.scss";

const EASE = [0.32, 0.72, 0, 1];
const CONFETTI_COLORS = ["#0a84ff", "#ff9f0a", "#30d158", "#ff375f", "#bf5af2", "#ffd60a"];
const CONFETTI_COUNT = 16;

// Small, self-contained burst instead of pulling in a confetti library for
// one animation — each piece flies outward from center along its own angle,
// fading and shrinking as it goes. Randomized once per mount (via useMemo,
// not on every render) rather than on a fixed grid, so the burst doesn't
// look mechanically identical every time it plays.
function Confetti() {
  const particles = useMemo(
    () =>
      Array.from({ length: CONFETTI_COUNT }, (_, i) => {
        const angle = (i / CONFETTI_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const distance = 70 + Math.random() * 50;
        return {
          id: i,
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance,
          rotate: Math.random() * 360,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          delay: Math.random() * 0.15,
        };
      }),
    []
  );

  return (
    <div className={styles.confettiField} aria-hidden="true">
      {particles.map((p) => (
        <motion.span
          key={p.id}
          className={styles.confettiPiece}
          style={{ background: p.color }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
          animate={{ x: p.x, y: p.y, opacity: 0, rotate: p.rotate, scale: 0.5 }}
          transition={{ duration: 0.9, delay: p.delay, ease: EASE }}
        />
      ))}
    </div>
  );
}

// One dialog for both outcomes (`result.status` is "success" | "failure")
// rather than two near-identical components — they share the same layout,
// just swap the icon/copy/confetti.
export function PaymentResultDialog({ result, onClose, onRetry }) {
  const open = Boolean(result);

  // `result` goes straight to null the instant the dialog is asked to
  // close, but Dialog/DialogContent don't unmount instantly — they play a
  // ~200ms fade/zoom-out (dialog.module.scss's enter-exit-animation) while
  // still rendering. Deriving content directly from `result` meant that,
  // for that whole closing window, a just-closed *success* dialog would
  // read `result?.status === "success"` as false and flash over to the
  // failure copy/icon before it finished fading out. Keeping the last
  // non-null result around for rendering — independent of `open`, which
  // still comes straight from `result` — means the closing animation shows
  // the outcome that was actually just displayed, not a reset default.
  const [displayResult, setDisplayResult] = useState(result);
  useEffect(() => {
    if (result) setDisplayResult(result);
  }, [result]);

  const isSuccess = displayResult?.status === "success";

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className={styles.content}>
        <div className={styles.iconStage}>
          {isSuccess && <Confetti />}
          <motion.div
            className={isSuccess ? styles.successBadge : styles.failureBadge}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            {isSuccess ? <Check size={28} /> : <X size={28} />}
          </motion.div>
        </div>
        <DialogHeader className={styles.header}>
          <DialogTitle>{isSuccess ? "Payment successful!" : "Payment failed"}</DialogTitle>
          <DialogDescription>
            {isSuccess
              ? `${displayResult?.credits ?? ""} credits have been added to your account.`
              : displayResult?.message || "Something went wrong while processing your payment."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className={styles.footer}>
          {!isSuccess && onRetry && (
            <Button variant="outline" onClick={onRetry}>
              Try again
            </Button>
          )}
          <Button onClick={onClose}>{isSuccess ? "Done" : "Close"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
