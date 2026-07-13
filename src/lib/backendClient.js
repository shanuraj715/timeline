import { cookies } from "next/headers";

// Server components that need auth/membership data call the backend
// directly over HTTP instead of touching MongoDB in-process, forwarding
// the incoming request's cookies manually since a server-side fetch()
// doesn't do that automatically the way credentials:"include" does
// client-side. Only used by server components — never imported client-side.
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:4000";

async function backendFetch(path) {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

  const res = await fetch(`${BACKEND_URL}${path}`, {
    headers: { Cookie: cookieHeader },
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  return { res, data };
}

/** Mirrors lib/auth/guards.js's getCurrentUser() — returns the safe user JSON, or null. */
export async function getCurrentUserFromBackend() {
  const { res, data } = await backendFetch("/api/auth/me");
  if (!res.ok || !data?.user) return null;
  return data.user;
}

/** Mirrors lib/auth/guards.js's getTimelineAndMembership() — returns { timeline: null, membership: null } if inaccessible. */
export async function getTimelineAndMembershipFromBackend(slug) {
  const { res, data } = await backendFetch(`/api/timelines/${encodeURIComponent(slug)}`);
  if (!res.ok || !data?.timeline) return { timeline: null, membership: null };
  return { timeline: data.timeline, membership: { role: data.timeline.role } };
}
