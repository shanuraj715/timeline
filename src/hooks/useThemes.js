"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

export function useTimelineTheme(slug) {
  return useQuery({
    queryKey: ["timeline-theme", slug],
    queryFn: () => apiFetch(`/api/timelines/${slug}/theme`),
    enabled: Boolean(slug),
  });
}

export function useThemeCatalog(slug, enabled = true) {
  return useQuery({
    queryKey: ["timeline-theme-catalog", slug],
    queryFn: () => apiFetch(`/api/timelines/${slug}/theme/catalog`),
    select: (data) => data.themes,
    enabled: Boolean(slug) && enabled,
  });
}

export function useSetBaseTheme(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (themeId) =>
      apiFetch(`/api/timelines/${slug}/theme`, { method: "PUT", body: JSON.stringify({ themeId }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["timeline-theme", slug] });
      queryClient.invalidateQueries({ queryKey: ["timeline-theme-catalog", slug] });
    },
  });
}

export function useAddThemeOverride(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiFetch(`/api/timelines/${slug}/theme/overrides`, { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["timeline-theme", slug] });
      queryClient.invalidateQueries({ queryKey: ["timeline-theme-catalog", slug] });
    },
  });
}

export function useRemoveThemeOverride(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (overrideId) =>
      apiFetch(`/api/timelines/${slug}/theme/overrides/${overrideId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["timeline-theme", slug] }),
  });
}
