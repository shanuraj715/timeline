"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Copy, Loader2, X } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STATUS_ICON = {
  ready: <CheckCircle2 className="h-4 w-4 text-(--color-success)" />,
  pending: <Loader2 className="h-4 w-4 animate-spin text-(--color-accent)" />,
  processing: <Loader2 className="h-4 w-4 animate-spin text-(--color-accent)" />,
  duplicate: <Copy className="h-4 w-4 text-(--color-warning)" />,
  failed: <AlertCircle className="h-4 w-4 text-(--color-danger)" />,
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
    <div className="fixed bottom-6 right-6 z-40 w-80 overflow-hidden rounded-(--radius-card) glass-panel border border-black/5 shadow-(--shadow-lifted) dark:border-white/10">
      <div className="flex items-center justify-between border-b border-black/5 px-4 py-3 dark:border-white/10">
        <p className="text-sm font-medium">
          {inProgress ? `Uploading ${doneCount}/${queue.length}` : `Uploaded ${queue.length} item${queue.length === 1 ? "" : "s"}`}
        </p>
        {!inProgress && (
          <Button variant="ghost" size="icon-sm" onClick={onClear}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
      <div className="max-h-72 overflow-y-auto p-2">
        <AnimatePresence initial={false}>
          {queue.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2.5 px-2 py-1.5"
            >
              <span className="shrink-0">
                {item.status === "queued" || item.status === "uploading" ? (
                  <Loader2 className="h-4 w-4 animate-spin text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)" />
                ) : (
                  STATUS_ICON[item.status]
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{item.name}</p>
                {item.status === "uploading" ? (
                  <Progress value={item.progress * 100} className="mt-1 h-1" />
                ) : (
                  <p
                    className={cn(
                      "text-[11px] text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)",
                      item.status === "failed" && "text-(--color-danger)"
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
