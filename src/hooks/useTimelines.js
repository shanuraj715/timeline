"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

function toQueryString(params = {}) {
  const usp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") usp.set(key, value);
  }
  const qs = usp.toString();
  return qs ? `?${qs}` : "";
}

// Paginated server-side (see routes/timelines.js's GET /) rather than
// fetching every timeline this account can see and slicing client-side —
// the dashboard is the one page every account lands on regardless of how
// many timelines they own or how many different people have shared
// timelines with them, so it's the one place a growing list can't be
// allowed to mean a growing page-load cost.
export function useTimelines({ q, page = 1, limit = 24 } = {}) {
  return useQuery({
    queryKey: ["timelines", q, page, limit],
    queryFn: () => apiFetch(`/api/timelines${toQueryString({ q, page, limit })}`),
    placeholderData: (previousData) => previousData,
  });
}

// Cheap, unpaginated — just the one number CreateTimelineDialog needs for
// its pre-submit "this will cost N credits" hint (see routes/timelines.js's
// GET /owned-count for why this couldn't just be derived from useTimelines
// once that became paginated).
export function useOwnedTimelineCount() {
  return useQuery({
    queryKey: ["timelines-owned-count"],
    queryFn: () => apiFetch("/api/timelines/owned-count"),
    select: (data) => data.count,
  });
}

export function useCreateTimeline() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiFetch("/api/timelines", { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["timelines"] });
      queryClient.invalidateQueries({ queryKey: ["timelines-owned-count"] });
    },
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["timelines"] });
      queryClient.invalidateQueries({ queryKey: ["timelines-trash"] });
      // A soft-deleted timeline no longer counts toward the free-tier
      // owned-timeline limit (see routes/timelines.js's POST / — it counts
      // deletedAt: null), so deleting one frees up a slot.
      queryClient.invalidateQueries({ queryKey: ["timelines-owned-count"] });
    },
  });
}

// Same endpoint useMembers.js's useRemoveMember(slug) already calls for an
// owner/admin removing someone else — this is that same self-removal path
// (see routes/timelines.js's DELETE /:slug/members/:userId, which lets a
// member remove themselves without needing the removeMembers permission),
// just named and invalidated for its actual call site: a shared member
// clearing a timeline off their own dashboard, not the Members panel.
// Doesn't touch the timeline itself or its other members — only this
// account's own membership.
export function useLeaveTimeline() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, userId }) => apiFetch(`/api/timelines/${slug}/members/${userId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["timelines"] }),
  });
}

// Deleting a timeline only soft-deletes it (see routes/timelines.js's
// DELETE /:slug) — this lists what's sitting in trash so the owner can
// restore it, same 30-day-then-permanently-purged window individual
// trashed media already has. Paginated for the same reason useTimelines
// is — deleting a large batch at once (or just letting things pile up over
// the 30-day retention window) shouldn't make this page's cost grow with it.
export function useTimelineTrash({ page = 1, limit = 24 } = {}) {
  return useQuery({
    queryKey: ["timelines-trash", page, limit],
    queryFn: () => apiFetch(`/api/timelines/trash${toQueryString({ page, limit })}`),
    placeholderData: (previousData) => previousData,
  });
}

export function useRestoreTimeline() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiFetch(`/api/timelines/${id}/restore`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["timelines-trash"] });
      queryClient.invalidateQueries({ queryKey: ["timelines"] });
      queryClient.invalidateQueries({ queryKey: ["timelines-owned-count"] });
    },
  });
}

export function usePurgeTimeline() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiFetch(`/api/timelines/${id}/permanent`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["timelines-trash"] }),
  });
}
