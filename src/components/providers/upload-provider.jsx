"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

const BATCH_SIZE = 6;
const MIN_PANEL_HEIGHT = 160;
const MAX_PANEL_HEIGHT = 560;

const UploadContext = createContext(null);

function uploadBatch(slug, files, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    for (const file of files) form.append("files", file, file.name);
    form.append("clientDates", JSON.stringify(files.map((f) => new Date(f.lastModified).toISOString())));

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/timelines/${slug}/media`);
    xhr.setRequestHeader("X-Requested-With", "timeline-app");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText).results);
        } catch (err) {
          reject(err);
        }
      } else {
        // Surface the backend's own message (e.g. the storage-quota-exceeded
        // explanation) instead of a bare status code, when there is one.
        let message = `Upload failed (${xhr.status})`;
        try {
          const body = JSON.parse(xhr.responseText);
          if (body?.error) message = body.error;
        } catch {
          // Response wasn't JSON — keep the generic message.
        }
        reject(new Error(message));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(form);
  });
}

/**
 * App-wide upload queue, mounted once at the root (see src/app/providers.jsx)
 * so it survives navigating between routes — previously this state lived in
 * a page-local hook instance, so switching from the timeline view back to
 * the dashboard mid-upload silently dropped the in-progress queue.
 */
export function UploadProvider({ children }) {
  const [queue, setQueue] = useState([]);
  const [collapsed, setCollapsed] = useState(false);
  const [panelHeight, setPanelHeight] = useState(320);
  const [quotaError, setQuotaError] = useState(null); // { fileCount, totalBytes, remaining } | null
  const queryClient = useQueryClient();
  const idCounter = useRef(0);

  const enqueue = useCallback(
    async (slug, fileList) => {
      const files = Array.from(fileList);
      if (!files.length) return;

      // Fail fast, before any file leaves the browser, if the whole
      // selection obviously can't fit — same total-batch-size rule the
      // backend enforces per upload request (POST .../media), just
      // surfaced instantly instead of waiting on a rejected request. This
      // is UX only: the backend re-checks with a fresh, live-computed
      // usedBytes and is the only check that's actually trusted, since
      // storage here could be stale by the time the upload lands (another
      // tab, another member uploading concurrently, etc).
      const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
      try {
        const storage = await apiFetch(`/api/timelines/${slug}/storage`);
        const remaining = Math.max(storage.quotaBytes - storage.usedBytes, 0);
        if (totalBytes > remaining) {
          setQuotaError({ fileCount: files.length, totalBytes, remaining });
          return;
        }
      } catch {
        // Couldn't check ahead of time (offline, transient error) — don't
        // block the user on a failed pre-flight call, let the upload
        // itself hit the backend's own quota check instead.
      }

      const items = files.map((file) => ({
        id: ++idCounter.current,
        slug,
        file,
        name: file.name,
        progress: 0,
        status: "queued",
      }));
      setQueue((prev) => [...prev, ...items]);
      setCollapsed(false);

      for (let i = 0; i < items.length; i += BATCH_SIZE) {
        const batch = items.slice(i, i + BATCH_SIZE);
        setQueue((prev) =>
          prev.map((q) => (batch.some((b) => b.id === q.id) ? { ...q, status: "uploading" } : q))
        );

        try {
          const results = await uploadBatch(
            slug,
            batch.map((b) => b.file),
            (fraction) => {
              setQueue((prev) =>
                prev.map((q) => (batch.some((b) => b.id === q.id) ? { ...q, progress: fraction } : q))
              );
            }
          );

          setQueue((prev) =>
            prev.map((q) => {
              const idx = batch.findIndex((b) => b.id === q.id);
              if (idx === -1) return q;
              const result = results[idx];
              return {
                ...q,
                progress: 1,
                status: result?.status || "failed",
                error: result?.error,
                mediaId: result?.mediaId,
              };
            })
          );
        } catch (err) {
          setQueue((prev) =>
            prev.map((q) =>
              batch.some((b) => b.id === q.id) ? { ...q, status: "failed", error: err.message } : q
            )
          );
        }
      }

      queryClient.invalidateQueries({ queryKey: ["days", slug] });
      queryClient.invalidateQueries({ queryKey: ["timelines"] });
      queryClient.invalidateQueries({ queryKey: ["mediaLibrary", slug] });
    },
    [queryClient]
  );

  const clear = useCallback(() => setQueue([]), []);
  const dismiss = useCallback((id) => setQueue((prev) => prev.filter((q) => q.id !== id)), []);
  const toggleCollapsed = useCallback(() => setCollapsed((v) => !v), []);
  const dismissQuotaError = useCallback(() => setQuotaError(null), []);

  const resizePanel = useCallback((height) => {
    setPanelHeight(Math.min(MAX_PANEL_HEIGHT, Math.max(MIN_PANEL_HEIGHT, height)));
  }, []);

  const value = useMemo(
    () => ({
      queue,
      enqueue,
      clear,
      dismiss,
      collapsed,
      toggleCollapsed,
      panelHeight,
      resizePanel,
      quotaError,
      dismissQuotaError,
    }),
    [queue, enqueue, clear, dismiss, collapsed, toggleCollapsed, panelHeight, resizePanel, quotaError, dismissQuotaError]
  );

  return <UploadContext.Provider value={value}>{children}</UploadContext.Provider>;
}

/**
 * `slug` narrows the returned `enqueue` to a specific timeline (so existing
 * call sites don't need to pass it on every call) — the underlying queue
 * itself is shared app-wide regardless of which slug enqueued each item.
 */
export function useUpload(slug) {
  const ctx = useContext(UploadContext);
  if (!ctx) throw new Error("useUpload must be used within an UploadProvider");
  const enqueue = useCallback((files) => ctx.enqueue(slug, files), [ctx, slug]);
  return { queue: ctx.queue, enqueue, clear: ctx.clear, dismiss: ctx.dismiss };
}

export function useUploadWidget() {
  const ctx = useContext(UploadContext);
  if (!ctx) throw new Error("useUploadWidget must be used within an UploadProvider");
  return ctx;
}
