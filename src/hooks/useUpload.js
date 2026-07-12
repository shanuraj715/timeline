"use client";

import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

const BATCH_SIZE = 6;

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
        reject(new Error(`Upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(form);
  });
}

/**
 * Drives a batched upload queue: files are grouped (BATCH_SIZE at a time)
 * into multipart requests so a folder of hundreds of photos doesn't become
 * hundreds of individual round trips, while still reporting per-file
 * progress and status back to the UI.
 */
export function useUpload(slug) {
  const [queue, setQueue] = useState([]);
  const queryClient = useQueryClient();
  const idCounter = useRef(0);

  const enqueue = useCallback(
    async (fileList) => {
      const files = Array.from(fileList);
      if (!files.length) return;

      const items = files.map((file) => ({
        id: ++idCounter.current,
        file,
        name: file.name,
        progress: 0,
        status: "queued",
      }));
      setQueue((prev) => [...prev, ...items]);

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
    },
    [slug, queryClient]
  );

  const clear = useCallback(() => setQueue([]), []);
  const dismiss = useCallback((id) => setQueue((prev) => prev.filter((q) => q.id !== id)), []);

  return { queue, enqueue, clear, dismiss };
}
