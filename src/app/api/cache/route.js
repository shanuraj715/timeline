import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getReport, recordPurge } from "@/lib/cacheTracker";
import {
  getPublicNav,
  getPublicFooter,
  getPublicBranding,
  getPublicAds,
  getPublicAnalytics,
  getPublicHomepage,
  getPublicWhyChooseUs,
  getPublicPricingPlans,
  getPublicFeatureFlags,
  getPublicPaymentGateways,
  getPublicPage,
} from "@/lib/backendClient";

// Internal, server-to-server only — called by timeline-backend's
// routes/cache.js, never directly by the admin panel's browser. Next's
// revalidateTag()/fetch cache can only be reached from code running
// *inside* this Next.js process, so the backend (which owns the admin
// permission check and the CMS page list) has no way to trigger this
// itself; it proxies here instead. Shares CACHE_REVALIDATE_SECRET with
// the backend's .env — keep both values identical.
//
// Kept in lockstep with timeline-backend/src/lib/cacheResources.js's
// STATIC_CACHE_RESOURCES list (same tag strings) — that file is just the
// admin UI's display catalog; this is the one that actually knows how to
// regenerate each tag, since only a fetcher function living in this
// project can do that.
const STATIC_WARMERS = {
  nav: getPublicNav,
  footer: getPublicFooter,
  branding: getPublicBranding,
  ads: getPublicAds,
  analytics: getPublicAnalytics,
  homepage: getPublicHomepage,
  "why-choose-us": getPublicWhyChooseUs,
  pricing: getPublicPricingPlans,
  "feature-flags": getPublicFeatureFlags,
  "payment-gateways": getPublicPaymentGateways,
};

function hasValidSecret(req) {
  const configured = process.env.CACHE_REVALIDATE_SECRET;
  const provided = req.headers.get("x-cache-secret");
  return Boolean(configured) && provided === configured;
}

async function warmTag(tag) {
  if (tag.startsWith("page:")) {
    await getPublicPage(tag.slice("page:".length));
    return;
  }
  const warmer = STATIC_WARMERS[tag];
  if (warmer) await warmer();
}

export async function GET(req) {
  if (!hasValidSecret(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ tags: getReport() });
}

export async function POST(req) {
  if (!hasValidSecret(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const action = body?.action;
  const tags = Array.isArray(body?.tags) && body.tags.length > 0 ? body.tags : Object.keys(STATIC_WARMERS);

  if (action === "purge") {
    for (const tag of tags) {
      revalidateTag(tag);
      recordPurge(tag);
    }
    return NextResponse.json({ ok: true, purged: tags });
  }

  if (action === "warm") {
    for (const tag of tags) {
      await warmTag(tag);
    }
    return NextResponse.json({ ok: true, warmed: tags });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
