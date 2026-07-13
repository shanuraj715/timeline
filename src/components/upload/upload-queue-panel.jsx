"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Copy, Loader2, X } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "@/components/upload/upload-queue-panel.module.scss";

const STATUS_ICON = {
  ready: <CheckCircle2 size={16} className={styles.iconSuccess} />,
  pending: <Loader2 size={16} className={styles.iconSpinAccent} />,
  processing: <Loader2 size={16} className={styles.iconSpinAccent} />,
  duplicate: <Copy size={16} className={styles.iconWarning} />,
  failed: <AlertCircle size={16} className={styles.iconDanger} />,
};

const STATUS_LABEL = {
  queued: "Waiting…",
  uploading: "Uploading…",
  ready: "Added",
  pending: "Processing video…",
  duplicate: "Already in this timeline",
  failed: "Failed",
};

export function UploadQueuePanel({ queue, onClear }) {
  if (!queue.length) return null;

  const inProgress = queue.some((q) => q.status === "queued" || q.status === "uploading");
  const doneCount = queue.filter((q) => !["queued", "uploading"].includes(q.status)).length;

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <p className={styles.headerText}>
          {inProgress ? `Uploading ${doneCount}/${queue.length}` : `Uploaded ${queue.length} item${queue.length === 1 ? "" : "s"}`}
        </p>
        {!inProgress && (
          <Button variant="ghost" size="icon-sm" onClick={onClear}>
            <X size={16} />
          </Button>
        )}
      </div>
      <div className={styles.list}>
        <AnimatePresence initial={false}>
          {queue.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className={styles.item}
            >
              <span className={styles.itemIcon}>
                {item.status === "queued" || item.status === "uploading" ? (
                  <Loader2 size={16} className={styles.iconMuted} />
                ) : (
                  STATUS_ICON[item.status]
                )}
              </span>
              <div className={styles.itemBody}>
                <p className={styles.itemName}>{item.name}</p>
                {item.status === "uploading" ? (
                  <Progress value={item.progress * 100} className={styles.itemProgress} />
                ) : (
                  <p
                    className={cn(
                      styles.itemStatus,
                      item.status === "failed" && styles.itemStatusFailed
                    )}
                  >
                    {item.error || STATUS_LABEL[item.status]}
                  </p>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
