"use client";

import { useEffect, useSyncExternalStore } from "react";
import { getMaintenanceSnapshot, subscribeMaintenance, setMaintenance } from "@/lib/maintenanceStore";
import { MaintenanceScreen } from "@/components/maintenance/maintenance-screen";

// Mounted once at the root (see app/providers.jsx), wrapping the routed
// page content specifically (not Toaster/GlobalUploadWidget/etc, which stay
// mounted regardless). apiClient.js flips the shared store the instant any
// client-side API call comes back with the maintenance response; this just
// renders the same screen in place of {children} for as long as that's true.
export function MaintenanceGate({ children }) {
  const state = useSyncExternalStore(subscribeMaintenance, getMaintenanceSnapshot, getMaintenanceSnapshot);

  useEffect(() => {
    // Catches maintenance mode already being on before this ever mounted —
    // a page that happens to make no API call at all (a static CMS page,
    // say) would otherwise never learn about it. Everything after first
    // mount is caught by apiClient.js's interception instead.
    let cancelled = false;
    fetch("/api/public/maintenance", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data?.enabled) {
          setMaintenance({ active: true, message: data.message || "" });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.active) return <MaintenanceScreen message={state.message} />;
  return children;
}
