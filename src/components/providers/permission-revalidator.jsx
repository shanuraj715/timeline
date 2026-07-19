"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { subscribeForbidden } from "@/lib/permissionStore";

// Renders nothing — mounted once at the root (see app/providers.jsx) purely
// for its effect. apiClient.js flips lib/permissionStore.js's signal the
// instant any API call comes back 403; this refetches every query whose
// data drives a permission check (timeline role, membership list) so a
// button/tile that shouldn't be actionable anymore actually stops being
// actionable, without the tab that's still open needing a manual reload.
// A stale UI is only ever a UX problem here, never a security one — every
// route re-checks the real permission server-side regardless of what any
// client happens to have cached (see lib/auth/guards.js) — this just makes
// the UI catch up to match.
export function PermissionRevalidator() {
  const queryClient = useQueryClient();

  useEffect(() => {
    return subscribeForbidden(() => {
      queryClient.invalidateQueries({ queryKey: ["timeline"] });
      queryClient.invalidateQueries({ queryKey: ["timelines"] });
      queryClient.invalidateQueries({ queryKey: ["members"] });
    });
  }, [queryClient]);

  return null;
}
