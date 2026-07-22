import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { recordFetch } from "@/lib/cacheTracker";

// Server components that need auth/membership data call the backend
// directly over HTTP instead of touching MongoDB in-process, forwarding
// the incoming request's cookies manually since a server-side fetch()
// doesn't do that automatically the way credentials:"include" does
// client-side. Only used by server components — never imported client-side.
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:4000";

// Safety-net TTL for the public-content cache below — on top of this,
// saving changes in the admin panel can purge the specific tag instantly
// (see app/api/cache/route.js); this is just the ceiling on how stale
// things can ever get if a purge is missed. 5 minutes.
const DEFAULT_REVALIDATE_SECONDS = 300;

// Mirrors the client-side interception in lib/apiClient.js, but for the
// server-rendered path: a server component hitting this during maintenance
// mode redirects straight to /maintenance before any HTML is ever sent,
// rather than rendering a half-broken page (or the null/empty fallback
// every function below otherwise returns for a failed request) and relying
// on a client-side API call to catch it after the fact. `redirect()` throws
// internally — that's intentional, it's meant to unwind out of whichever
// server component called in here uncaught, same as it would from that
// component's own body.
function maybeRedirectToMaintenance(res, data) {
  if (res.status === 503 && data?.code === "MAINTENANCE_MODE") {
    redirect("/maintenance");
  }
}

async function backendFetch(path) {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

  const res = await fetch(`${BACKEND_URL}${path}`, {
    headers: { Cookie: cookieHeader },
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  maybeRedirectToMaintenance(res, data);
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
//
// Passing `tag` opts into Next's fetch (Data) cache instead of `no-store`:
// this content is identical for every visitor and only changes when an
// admin edits it, so re-fetching + re-querying Mongo on every single page
// view was pure waste. `revalidate` is the safety-net TTL; the admin
// panel's Cache page (backed by app/api/cache/route.js) can purge or warm
// a specific tag on demand for instant invalidation. Auth/session/IP-
// specific calls (getCurrentUserFromBackend, timeline membership, currency
// detection) deliberately do NOT take a tag and stay `no-store` — caching
// those would leak one visitor's data to another.
async function publicFetch(path, { tag, revalidate = DEFAULT_REVALIDATE_SECONDS } = {}) {
  const start = Date.now();
  const res = await fetch(
    `${BACKEND_URL}${path}`,
    tag ? { next: { revalidate, tags: [tag] } } : { cache: "no-store" }
  );
  if (tag) recordFetch(tag, Date.now() - start, revalidate);
  const data = await res.json().catch(() => null);
  maybeRedirectToMaintenance(res, data);
  return { res, data };
}

export async function getPublicNav() {
  const { res, data } = await publicFetch("/api/public/nav", { tag: "nav" });
  return res.ok ? data.items : [];
}

export async function getPublicFooter() {
  const { res, data } = await publicFetch("/api/public/footer", { tag: "footer" });
  return res.ok ? data.columns : [];
}

export async function getPublicPage(slug) {
  const { res, data } = await publicFetch(`/api/public/pages/${encodeURIComponent(slug)}`, {
    tag: `page:${slug}`,
  });
  return res.ok ? data.page : null;
}

export async function getPublicBranding() {
  const { res, data } = await publicFetch("/api/public/branding", { tag: "branding" });
  return res.ok ? data.branding : null;
}

// Safe fallback shape — every AdSlot/AdblockGate call site treats a missing
// publisherId / empty placements list as "ads are off", so a backend outage
// here just means no ads render rather than a thrown error taking the page
// down with it.
const EMPTY_ADS = {
  settings: { adsEnabled: false, publisherId: "", adBlockDetectionEnabled: false, adBlockMessage: "" },
  placements: [],
};

export async function getPublicAds() {
  const { res, data } = await publicFetch("/api/public/ads", { tag: "ads" });
  if (!res.ok || !data?.settings) return EMPTY_ADS;
  return { settings: data.settings, placements: data.placements || [] };
}

// Safe fallback — a backend outage here just means GA doesn't load, not a
// broken page (same treatment as getPublicAds' EMPTY_ADS above).
const EMPTY_ANALYTICS = { enabled: false, measurementId: null };

export async function getPublicAnalytics() {
  const { res, data } = await publicFetch("/api/public/analytics-settings", { tag: "analytics" });
  if (!res.ok || !data?.enabled) return EMPTY_ANALYTICS;
  return { enabled: true, measurementId: data.measurementId };
}

export async function getPublicHomepage() {
  const { res, data } = await publicFetch("/api/public/homepage", { tag: "homepage" });
  return res.ok ? data.homepage : null;
}

export async function getPublicWhyChooseUs() {
  const { res, data } = await publicFetch("/api/public/why-choose-us", { tag: "why-choose-us" });
  return res.ok ? data.whyChooseUs : null;
}

export async function getPublicPricingPlans() {
  const { res, data } = await publicFetch("/api/public/pricing", { tag: "pricing" });
  return res.ok ? data.plans : [];
}

export async function getPublicFeatureFlags() {
  const { res, data } = await publicFetch("/api/public/feature-flags", { tag: "feature-flags" });
  return res.ok ? data.flags : {};
}

export async function getPublicPaymentGateways() {
  const { res, data } = await publicFetch("/api/public/payment-gateways", { tag: "payment-gateways" });
  return res.ok ? data.gateways : [];
}

// Resolved server-side (not via a client-side fetch after mount) so the
// correct currency is already baked into the first HTML the browser gets
// — a client-only fetch meant the page briefly rendered with a fallback
// currency, then visibly swapped to the real one once detection resolved.
// The backend detects by IP (lib/countryCurrencyMap.js), so the incoming
// request's own x-forwarded-for/x-real-ip has to be forwarded through
// explicitly — a server-to-server fetch() doesn't carry the original
// browser's IP the way a client-side request proxied through Next's
// rewrites does.
export async function getDetectedCurrency() {
  const headerStore = await headers();
  const forwardedFor = headerStore.get("x-forwarded-for");
  const realIp = headerStore.get("x-real-ip");

  const res = await fetch(`${BACKEND_URL}/api/public/currencies`, {
    headers: {
      ...(forwardedFor ? { "x-forwarded-for": forwardedFor } : {}),
      ...(realIp ? { "x-real-ip": realIp } : {}),
    },
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  maybeRedirectToMaintenance(res, data);
  return res.ok ? data.detected : null;
}
