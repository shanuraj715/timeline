"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

export function useAdminStats() {
  return useQuery({ queryKey: ["admin", "stats"], queryFn: () => apiFetch("/api/admin/stats") });
}

export function useAdminUsers(q) {
  return useQuery({
    queryKey: ["admin", "users", q],
    queryFn: () => apiFetch(`/api/admin/users${q ? `?q=${encodeURIComponent(q)}` : ""}`),
    select: (data) => data.users,
  });
}

export function useAdminUserAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }) =>
      apiFetch(`/api/admin/users/${id}`, { method: "PATCH", body: JSON.stringify({ action }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "users"] }),
  });
}

export function useAdminTimelines(q) {
  return useQuery({
    queryKey: ["admin", "timelines", q],
    queryFn: () => apiFetch(`/api/admin/timelines${q ? `?q=${encodeURIComponent(q)}` : ""}`),
    select: (data) => data.timelines,
  });
}

export function useAdminSecurityLog() {
  return useQuery({
    queryKey: ["admin", "security-log"],
    queryFn: () => apiFetch("/api/admin/security-log"),
    select: (data) => data.events,
  });
}
