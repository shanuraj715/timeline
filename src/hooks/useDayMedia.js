"use client";

import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

export function useDayMedia(slug, dayKey) {
  return useQuery({
    queryKey: ["dayMedia", slug, dayKey],
    queryFn: () => apiFetch(`/api/timelines/${slug}/days/${dayKey}`),
    select: (data) => data.media,
    enabled: Boolean(slug && dayKey),
  });
}

function invalidateMediaViews(queryClient) {
  queryClient.invalidateQueries({ queryKey: ["dayMedia"] });
  queryClient.invalidateQueries({ queryKey: ["days"] });
  queryClient.invalidateQueries({ queryKey: ["mediaLibrary"] });
  queryClient.invalidateQueries({ queryKey: ["trash"] });
  queryClient.invalidateQueries({ queryKey: ["search"] });
}

export function useUpdateMedia() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) =>
      apiFetch(`/api/media/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
    onSuccess: () => invalidateMediaViews(queryClient),
  });
}

export function useDeleteMedia() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiFetch(`/api/media/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidateMediaViews(queryClient),
  });
}
