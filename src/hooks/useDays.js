"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

/**
 * Bidirectional infinite pagination over a timeline's day nodes.
 * Pages are kept in ascending (oldest -> newest) order once flattened, and
 * `maxPages` bounds how much stays in memory so a decades-long archive
 * doesn't grow the page unboundedly as the user scrolls.
 */
export function useDays(slug) {
  return useInfiniteQuery({
    queryKey: ["days", slug],
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams();
      if (pageParam?.cursor) {
        params.set("cursor", pageParam.cursor);
        params.set("direction", pageParam.direction);
      }
      return apiFetch(`/api/timelines/${slug}/days?${params.toString()}`);
    },
    initialPageParam: null,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore.newer && lastPage.days.length
        ? { cursor: lastPage.days[lastPage.days.length - 1].dayKey, direction: "newer" }
        : undefined,
    getPreviousPageParam: (firstPage) =>
      firstPage.hasMore.older && firstPage.days.length
        ? { cursor: firstPage.days[0].dayKey, direction: "older" }
        : undefined,
    maxPages: 8,
    enabled: Boolean(slug),
  });
}

export function useUpdateDayCaption(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ dayKey, caption }) =>
      apiFetch(`/api/timelines/${slug}/days/${dayKey}`, { method: "PATCH", body: JSON.stringify({ caption }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["days", slug] }),
  });
}
