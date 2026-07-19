"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

const QUERY_DEBOUNCE_MS = 300;

// Only the free-text field needs debouncing — the other filters (year,
// tags, favorite, type…) change via discrete clicks, not keystrokes, so
// debouncing them too would just add a perceived-lag delay to a toggle
// click for no benefit.
function useDebouncedQuery(filters) {
  const [debouncedQ, setDebouncedQ] = useState(filters.q);

  useEffect(() => {
    if (filters.q === debouncedQ) return;
    const timer = setTimeout(() => setDebouncedQ(filters.q), QUERY_DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.q]);

  return debouncedQ;
}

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
  const debouncedQ = useDebouncedQuery(filters);
  const effectiveFilters = { ...filters, q: debouncedQ };

  return useQuery({
    queryKey: ["search", slug, effectiveFilters],
    queryFn: () => apiFetch(`/api/timelines/${slug}/media/search?${buildQuery(effectiveFilters)}`),
    select: (data) => data.results,
    enabled: Boolean(slug) && hasAnyFilter(effectiveFilters),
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
