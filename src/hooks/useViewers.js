"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

export function useTimelineViewers(slug) {
  return useQuery({
    queryKey: ["timeline-viewers", slug],
    queryFn: () => apiFetch(`/api/timelines/${slug}/viewers`),
    enabled: Boolean(slug),
  });
}

export function useUnlockViewers(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch(`/api/timelines/${slug}/viewers/unlock`, { method: "POST" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["timeline-viewers", slug] }),
  });
}
