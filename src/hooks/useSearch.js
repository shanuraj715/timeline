"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

function buildQuery(filters) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.year) params.set("year", filters.year);
  if (filters.month) params.set("month", filters.month);
  if (filters.tags?.length) params.set("tags", filters.tags.join(","));
  if (filters.people?.length) params.set("people", filters.people.join(","));
  if (filters.location) params.set("location", filters.location);
  if (filters.favorite) params.set("favorite", "true");
  if (filters.type) params.set("type", filters.type);
  return params.toString();
}

function hasAnyFilter(filters) {
  return Boolean(
    filters.q ||
      filters.year ||
      filters.month ||
      filters.tags?.length ||
      filters.people?.length ||
      filters.location ||
      filters.favorite ||
      filters.type
  );
}

export function useSearch(slug, filters) {
  return useQuery({
    queryKey: ["search", slug, filters],
    queryFn: () => apiFetch(`/api/timelines/${slug}/media/search?${buildQuery(filters)}`),
    select: (data) => data.results,
    enabled: Boolean(slug) && hasAnyFilter(filters),
  });
}

export function useFacets(slug, enabled = true) {
  return useQuery({
    queryKey: ["facets", slug],
    queryFn: () => apiFetch(`/api/timelines/${slug}/facets`),
    enabled: Boolean(slug) && enabled,
    staleTime: 5 * 60_000,
  });
}
