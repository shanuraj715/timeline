"use client";

import { useCallback, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp, Copy, HardDrive, Loader2, X } from "lucide-react";
import { useUploadWidget } from "@/components/providers/upload-provider";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { formatBytes } from "@/lib/format";
import styles from "@/components/upload/global-upload-widget.module.scss";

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

export function GlobalUploadWidget() {
  const { queue, clear, collapsed, toggleCollapsed, panelHeight, resizePanel, quotaError, dismissQuotaError } =
    useUploadWidget();
  const dragState = useRef(null);

  const onResizeStart = useCallback(
    (e) => {
      dragState.current = { startY: e.clientY, startHeight: panelHeight };
      window.addEventListener("pointermove", onResizeMove);
      window.addEventListener("pointerup", onResizeEnd);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [panelHeight]
  );

  const onResizeMove = useCallback((e) => {
    if (!dragState.current) return;
    // Dragging the handle up (negative deltaY) grows the panel — it's
    // anchored to the bottom-right corner, so "up" should mean "taller".
    const delta = dragState.current.startY - e.clientY;
    resizePanel(dragState.current.startHeight + delta);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onResizeEnd = useCallback(() => {
    dragState.current = null;
    window.removeEventListener("pointermove", onResizeMove);
    window.removeEventListener("pointerup", onResizeEnd);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const inProgress = queue.some((q) => q.status === "queued" || q.status === "uploading");
  const doneCount = queue.filter((q) => !["queued", "uploading"].includes(q.status)).length;

  return (
    <>
      {queue.length > 0 && (
        <div className={cn(styles.panel, collapsed && styles.panelCollapsed)}>
          {!collapsed && (
            <div className={styles.resizeHandle} onPointerDown={onResizeStart} aria-hidden="true" />
          )}
          <div className={styles.header}>
            <p className={styles.headerText}>
              {inProgress
                ? `Uploading ${doneCount}/${queue.length}`
                : `Uploaded ${queue.length} item${queue.length === 1 ? "" : "s"}`}
            </p>
            <div className={styles.headerActions}>
              <Button variant="ghost" size="icon-sm" onClick={toggleCollapsed} aria-label={collapsed ? "Expand" : "Collapse"}>
                {collapsed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </Button>
              {!inProgress && (
                <Button variant="ghost" size="icon-sm" onClick={clear} aria-label="Dismiss all">
                  <X size={16} />
                </Button>
              )}
            </div>
          </div>
          {!collapsed && (
            <div className={styles.list} style={{ maxHeight: panelHeight }}>
              <AnimatePresence initial={false}>
                {queue.map((item) => {
                  const isDuplicate = item.status === "duplicate" && item.mediaId;
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className={cn(styles.item, isDuplicate && styles.itemClickable)}
                      onClick={
                        isDuplicate
                          ? () => toast.info("This photo is already in this timeline.")
                          : undefined
                      }
                      role={isDuplicate ? "button" : undefined}
                      tabIndex={isDuplicate ? 0 : undefined}
                    >
                      <span className={styles.itemIcon}>
                        {item.status === "queued" || item.status === "uploading" ? (
                          <Loader2 size={16} className={styles.iconMuted} />
                        ) : (
                          STATUS_ICON[item.status]
                        )}
                      </span>
                      <div className={styles.itemBody}>
                        <div className={styles.itemNameRow}>
                          <p className={styles.itemFileName}>{item.name}</p>
                          <span className={styles.itemFileSize}>{formatBytes(item.file.size)}</span>
                        </div>
                        {item.status === "uploading" ? (
                          <Progress value={item.progress * 100} className={styles.itemProgress} />
                        ) : (
                          <p
                            className={cn(
                              styles.itemStatus,
                              item.status === "failed" && styles.itemStatusFailed,
                              isDuplicate && styles.itemStatusClickable
                            )}
                          >
                            {item.error || STATUS_LABEL[item.status]}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

      <AlertDialog open={Boolean(quotaError)} onOpenChange={(open) => !open && dismissQuotaError()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Not enough storage</AlertDialogTitle>
            <AlertDialogDescription>
              {quotaError && (
                <>
                  {quotaError.fileCount} file{quotaError.fileCount === 1 ? "" : "s"} you selected (
                  {formatBytes(quotaError.totalBytes)} total) won&apos;t fit — this timeline only has{" "}
                  {formatBytes(quotaError.remaining)} of space left. Free up space or buy more storage, then try
                  again.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={dismissQuotaError}>
              <HardDrive size={14} /> Got it
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
