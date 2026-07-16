import { redirect } from "next/navigation";
import { MaintenanceScreen } from "@/components/maintenance/maintenance-screen";

export const metadata = {
  title: "Maintenance",
};

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:4000";

async function fetchMaintenanceState() {
  try {
    const res = await fetch(`${BACKEND_URL}/api/public/maintenance`, { cache: "no-store" });
    const data = await res.json();
    return { enabled: Boolean(data?.enabled), message: data?.message || "" };
  } catch {
    // Can't reach the backend at all — err toward showing the maintenance
    // screen rather than redirecting into a page that'll just fail its own
    // data fetches right after.
    return { enabled: true, message: "" };
  }
}

// Reached two ways: a server component's backend fetch redirecting here
// (see lib/backendClient.js) when the backend is already in maintenance
// mode, or a direct navigation/bookmark. Either way this checks the real
// status itself on every load rather than trusting the client that landed
// here — otherwise, once maintenance mode is turned back off,
// MaintenanceScreen's own self-refresh (window.location.reload()) would
// just reload this same /maintenance URL, which rendered unconditionally
// and would show the screen again regardless of the actual status,
// reloading forever. Redirecting away the moment the backend says it's
// safe breaks that loop at the source.
export default async function MaintenancePage() {
  const state = await fetchMaintenanceState();
  if (!state.enabled) redirect("/");
  return <MaintenanceScreen message={state.message} />;
}
