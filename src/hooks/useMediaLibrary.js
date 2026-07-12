"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

export function useMediaLibrary(slug, status) {
  return useQuery({
    queryKey: ["mediaLibrary", slug, status],
    queryFn: () => apiFetch(`/api/timelines/${slug}/media?${status ? `status=${status}` : ""}`),
    select: (data) => data.media,
    enabled: Boolean(slug),
  });
}

export function useTrash(slug) {
  return useQuery({
    queryKey: ["trash", slug],
    queryFn: () => apiFetch(`/api/timelines/${slug}/trash`),
    select: (data) => data.media,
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
