import { NextResponse } from "next/server";
import { verifyAccessToken } from "@/lib/auth/jwt";
import { ACCESS_COOKIE } from "@/lib/auth/cookies";
import packageJson from "../package.json";

// Single source of truth: package.json's own "version" field, same policy
// as the backend's X-API-Version — bumped (patch, unless told otherwise) as
// part of a normal deploy's PR, left alone for a silent deploy.
const APP_VERSION = packageJson.version;

// Runs on the Edge runtime: verifies the access token's signature/expiry
// only, and redirects at the page level. It is NOT the authorization
// boundary — it never touches the database, so per-timeline roles and the
// superadmin flag are re-verified for real in every route handler / server
// component (see lib/auth/guards.js). This is just fast, cheap UX routing.

// "/timeline" is deliberately NOT here — a timeline can be Public (with or
// without guest/anonymous viewing enabled, see routes/timelines.js's
// resolveTimelineViewAccess), so whether a given /timeline/:slug request
// needs a login is a per-timeline, DB-backed decision this Edge-runtime
// middleware has no way to make (it never touches the database). That
// decision, and the redirect, happens in app/timeline/[slug]/page.jsx
// itself, which calls the real backend.
const PROTECTED_PREFIXES = ["/dashboard", "/invite", "/complete-profile"];
const AUTH_ROUTES = ["/login", "/register"];

// 'unsafe-eval' is dev-only — Next's dev-mode React Refresh / eval-based
// source maps require it; the production build does not.
const isDev = process.env.NODE_ENV !== "production";

// Razorpay's Checkout widget (the pricing page's buy-credits flow) needs its
// script allowed, its own iframe (for 3DS/other redirect flows), and XHR
// access to its API. Google reCAPTCHA v3 (login/register, only active when
// a site key is configured) needs its script + badge iframe. Google AdSense
// (see components/shared/ad-slot.jsx / adsense-loader.jsx — only active
// once an admin sets a publisherId) needs its loader script,
// beacon/impression XHR calls, its ad-rendering iframes, and any image
// creative served directly rather than through an iframe. Google Analytics
// (see app/layout.jsx — only active once an admin sets a Measurement ID)
// needs its gtag.js loader script plus fetch/beacon access to send hits.
// Everything else stays 'self'-only.
//
// These optional integrations' domains are allowlisted unconditionally,
// regardless of whether each is actually configured/enabled right now —
// this header is built with no DB access at all (Edge runtime), so it can't
// cheaply vary per-request on that; the integrations themselves already
// gate whether their script tag ever renders.
//
// `'nonce-${nonce}'` replaces what used to be 'unsafe-inline' — a fresh
// nonce is generated per request below and threaded through both the
// response's own CSP header and an `x-nonce` request header that reaches
// Next's own request-header reading; Next detects this shape and
// automatically applies the same nonce to its own framework-injected
// inline scripts (the RSC streaming payload), no further wiring needed —
// see https://nextjs.org/docs/app/guides/content-security-policy. Only
// script-src moved to nonce-based; style-src keeps 'unsafe-inline' since
// inline styles are a much weaker injection vector and nonce-ing them
// would require touching every CSS-in-JS-ish style prop in the app for
// comparatively little benefit.
function buildCsp(nonce) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' https://checkout.razorpay.com https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/ https://pagead2.googlesyndication.com https://adservice.google.com https://googleads.g.doubleclick.net https://www.googletagmanager.com${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data: https://*.razorpay.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://www.google.com",
    "media-src 'self' blob:",
    "font-src 'self'",
    "connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com",
    "frame-src https://api.razorpay.com https://checkout.razorpay.com https://www.google.com/recaptcha/ https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://www.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(ACCESS_COOKIE)?.value;
  const claims = token ? await verifyAccessToken(token) : null;
  const isAuthed = Boolean(claims);

  // "/" is deliberately NOT protected and NOT an auth-route redirect target
  // — it's the public marketing homepage (see app/(public)/page.jsx), shown
  // to every visitor regardless of login state. Only /login and /register
  // bounce an already-authed visitor onward, to /dashboard.
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const isAuthRoute = AUTH_ROUTES.includes(pathname);

  if (isProtected && !isAuthed) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    if (pathname !== "/") url.searchParams.set("next", pathname);
    const redirectResponse = NextResponse.redirect(url);
    redirectResponse.headers.set("X-App-Version", APP_VERSION);
    return redirectResponse;
  }

  if (isAuthed && isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    const redirectResponse = NextResponse.redirect(url);
    redirectResponse.headers.set("X-App-Version", APP_VERSION);
    return redirectResponse;
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-App-Version", APP_VERSION);
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico)$).*)"],
};
