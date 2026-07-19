"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

export function useMembers(slug) {
  return useQuery({
    queryKey: ["members", slug],
    queryFn: () => apiFetch(`/api/timelines/${slug}/members`),
    select: (data) => data.members,
    enabled: Boolean(slug),
  });
}

export function useUpdateMemberRole(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }) =>
      apiFetch(`/api/timelines/${slug}/members/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["members", slug] }),
  });
}

export function useRemoveMember(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId) => apiFetch(`/api/timelines/${slug}/members/${userId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["members", slug] }),
  });
}

export function useTransferOwnership(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (newOwnerUserId) =>
      apiFetch(`/api/timelines/${slug}/transfer-ownership`, {
        method: "POST",
        body: JSON.stringify({ newOwnerUserId }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["members", slug] }),
  });
}

export function useInvitations(slug) {
  return useQuery({
    queryKey: ["invitations", slug],
    queryFn: () => apiFetch(`/api/timelines/${slug}/invitations`),
    select: (data) => data.invitations,
    enabled: Boolean(slug),
  });
}

export function useCreateInvitation(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiFetch(`/api/timelines/${slug}/invitations`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["invitations", slug] }),
  });
}

export function useRevokeInvitation(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiFetch(`/api/timelines/${slug}/invitations/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["invitations", slug] }),
  });
}
