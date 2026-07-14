"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

export function usePlatformSettings() {
  return useQuery({
    queryKey: ["platform-settings"],
    queryFn: () => apiFetch("/api/settings"),
    select: (data) => data.settings,
    staleTime: 5 * 60 * 1000, // rarely changes; avoid refetching on every mount
  });
}
