"use client";

import { useMutation } from "@tanstack/react-query";
import { apiFetch } from "@/lib/apiClient";

export function useShareMedia() {
  return useMutation({
    mutationFn: (id) => apiFetch(`/api/media/${id}/share`, { method: "POST" }),
  });
}
