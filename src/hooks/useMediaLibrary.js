"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

export function useMediaLibrary(slug, { status, page = 1, limit = 60 } = {}) {
  return useQuery({
    queryKey: ["mediaLibrary", slug, status, page, limit],
    queryFn: () =>
      apiFetch(
        `/api/timelines/${slug}/media?page=${page}&limit=${limit}${status ? `&status=${status}` : ""}`
      ),
    // Keeps the previous page's data on screen (instead of a loading flash)
    // while the next page is being fetched — react-query v5 dropped
    // `keepPreviousData` as a query option in favor of this placeholder.
    placeholderData: (previousData) => previousData,
    enabled: Boolean(slug),
  });
}

export function useTrash(slug, { page = 1, limit = 60 } = {}) {
  return useQuery({
    queryKey: ["trash", slug, page, limit],
    queryFn: () => apiFetch(`/api/timelines/${slug}/trash?page=${page}&limit=${limit}`),
    placeholderData: (previousData) => previousData,
    enabled: Boolean(slug),
  });
}

export function useRestoreMedia(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiFetch(`/api/media/${id}/restore`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trash", slug] });
      queryClient.invalidateQueries({ queryKey: ["days", slug] });
      queryClient.invalidateQueries({ queryKey: ["mediaLibrary", slug] });
    },
  });
}

export function useActivity(slug) {
  return useQuery({
    queryKey: ["activity", slug],
    queryFn: () => apiFetch(`/api/timelines/${slug}/activity`),
    select: (data) => data.activity,
    enabled: Boolean(slug),
  });
}
