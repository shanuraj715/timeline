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

/** Mirrors routes/timelines.js's GET /:slug/theme — returns { baseTheme: null, overrides: [] } if inaccessible. */
export async function getTimelineThemeFromBackend(slug) {
  const { res, data } = await backendFetch(`/api/timelines/${encodeURIComponent(slug)}/theme`);
  if (!res.ok) return { baseTheme: null, overrides: [] };
  return { baseTheme: data.baseTheme, overrides: data.overrides || [] };
}

// The public-content fetches below carry no cookie — they're intentionally
// unauthenticated data (nav/footer/pages/pricing/flags/gateways), same as
// the backend's own /api/public/* routes.
async function publicFetch(path) {
  const res = await fetch(`${BACKEND_URL}${path}`, { cache: "no-store" });
  const data = await res.json().catch(() => null);
  return { res, data };
}

export async function getPublicNav() {
  const { res, data } = await publicFetch("/api/public/nav");
  return res.ok ? data.items : [];
}

export async function getPublicFooter() {
  const { res, data } = await publicFetch("/api/public/footer");
  return res.ok ? data.columns : [];
}

export async function getPublicPage(slug) {
  const { res, data } = await publicFetch(`/api/public/pages/${encodeURIComponent(slug)}`);
  return res.ok ? data.page : null;
}

export async function getPublicPricingPlans() {
  const { res, data } = await publicFetch("/api/public/pricing");
  return res.ok ? data.plans : [];
}

export async function getPublicFeatureFlags() {
  const { res, data } = await publicFetch("/api/public/feature-flags");
  return res.ok ? data.flags : {};
}

export async function getPublicPaymentGateways() {
  const { res, data } = await publicFetch("/api/public/payment-gateways");
  return res.ok ? data.gateways : [];
}
