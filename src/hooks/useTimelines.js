"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

export function useTimelines() {
  return useQuery({
    queryKey: ["timelines"],
    queryFn: () => apiFetch("/api/timelines"),
    select: (data) => data.timelines,
  });
}

export function useCreateTimeline() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiFetch("/api/timelines", { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["timelines"] }),
  });
}

export function useTimeline(slug) {
  return useQuery({
    queryKey: ["timeline", slug],
    queryFn: () => apiFetch(`/api/timelines/${slug}`),
    select: (data) => data.timeline,
    enabled: Boolean(slug),
  });
}

export function useUpdateTimeline(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiFetch(`/api/timelines/${slug}`, { method: "PATCH", body: JSON.stringify(payload) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["timeline", slug] });
      queryClient.invalidateQueries({ queryKey: ["timelines"] });
    },
  });
}

export function useDeleteTimeline(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch(`/api/timelines/${slug}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["timelines"] }),
  });
}
