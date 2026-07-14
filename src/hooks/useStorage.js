"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

export function useTimelineStorage(slug) {
  return useQuery({
    queryKey: ["timeline-storage", slug],
    queryFn: () => apiFetch(`/api/timelines/${slug}/storage`),
    enabled: Boolean(slug),
  });
}

export function usePurchaseStorage(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (bytes) =>
      apiFetch(`/api/timelines/${slug}/storage/purchase`, {
        method: "POST",
        body: JSON.stringify({ bytes }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["timeline-storage", slug] }),
  });
}
