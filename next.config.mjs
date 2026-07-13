import path from "node:path";

// script-src allows 'unsafe-inline' because a fully nonce-based CSP needs
// per-request nonce wiring through middleware into Next's own script tags,
// which risks silently breaking hydration app-wide if misconfigured. React
// escapes all rendered content by default and the app never uses
// dangerouslySetInnerHTML, so this CSP is defense-in-depth on top of an
// already-safe rendering path, not the only thing preventing XSS. A
// nonce-based strict-dynamic policy is documented as a future improvement.
//
// 'unsafe-eval' is added in development only — Next's dev-mode React
// Refresh / eval-based source maps require it; the production build does not.
const isDev = process.env.NODE_ENV !== "production";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "media-src 'self' blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(self)",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "Content-Security-Policy", value: CSP },
];

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:4000";

const nextConfig = {
  reactStrictMode: true,
  eslint: {
    dirs: ["src", "scripts"],
  },
  images: {
    remotePatterns: [],
  },
  sassOptions: {
    includePaths: [path.join(process.cwd(), "src/styles")],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  // Backend-split migration (see the plan in progress): routes get added here
  // one at a time, in lockstep with removing their Next.js API route
  // equivalent, as each chunk of src/app/api/** is ported to the standalone
  // backend project. Using `beforeFiles` + an explicit path list (not a
  // blanket /api/:path*) is deliberate — anything NOT listed here keeps
  // hitting this project's own not-yet-migrated route handlers, so the app
  // stays fully working throughout the migration instead of breaking every
  // route the moment this file changes. The browser never sees the backend's
  // own origin: Next.js proxies the request server-side, so cookies/CSRF/CSP
  // all keep working exactly as before.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/api/health", destination: `${BACKEND_URL}/api/health` },
        { source: "/api/auth/me", destination: `${BACKEND_URL}/api/auth/me` },
        { source: "/api/auth/login", destination: `${BACKEND_URL}/api/auth/login` },
        { source: "/api/auth/register", destination: `${BACKEND_URL}/api/auth/register` },
        { source: "/api/auth/refresh", destination: `${BACKEND_URL}/api/auth/refresh` },
        { source: "/api/auth/logout", destination: `${BACKEND_URL}/api/auth/logout` },
        { source: "/api/auth/change-password", destination: `${BACKEND_URL}/api/auth/change-password` },
        { source: "/api/auth/sessions", destination: `${BACKEND_URL}/api/auth/sessions` },
        { source: "/api/auth/sessions/:id", destination: `${BACKEND_URL}/api/auth/sessions/:id` },
        { source: "/api/admin/stats", destination: `${BACKEND_URL}/api/admin/stats` },
        { source: "/api/admin/users", destination: `${BACKEND_URL}/api/admin/users` },
        { source: "/api/admin/users/:id", destination: `${BACKEND_URL}/api/admin/users/:id` },
        { source: "/api/admin/timelines", destination: `${BACKEND_URL}/api/admin/timelines` },
        { source: "/api/admin/security-log", destination: `${BACKEND_URL}/api/admin/security-log` },
        { source: "/api/timelines", destination: `${BACKEND_URL}/api/timelines` },
        { source: "/api/timelines/:slug", destination: `${BACKEND_URL}/api/timelines/:slug` },
        { source: "/api/timelines/:slug/activity", destination: `${BACKEND_URL}/api/timelines/:slug/activity` },
        { source: "/api/timelines/:slug/days", destination: `${BACKEND_URL}/api/timelines/:slug/days` },
        { source: "/api/timelines/:slug/days/:dayKey", destination: `${BACKEND_URL}/api/timelines/:slug/days/:dayKey` },
        { source: "/api/timelines/:slug/facets", destination: `${BACKEND_URL}/api/timelines/:slug/facets` },
        { source: "/api/timelines/:slug/members", destination: `${BACKEND_URL}/api/timelines/:slug/members` },
        { source: "/api/timelines/:slug/members/:userId", destination: `${BACKEND_URL}/api/timelines/:slug/members/:userId` },
        { source: "/api/timelines/:slug/invitations", destination: `${BACKEND_URL}/api/timelines/:slug/invitations` },
        { source: "/api/timelines/:slug/invitations/:id", destination: `${BACKEND_URL}/api/timelines/:slug/invitations/:id` },
        { source: "/api/invitations/:token", destination: `${BACKEND_URL}/api/invitations/:token` },
        { source: "/api/invitations/:token/accept", destination: `${BACKEND_URL}/api/invitations/:token/accept` },
        { source: "/api/timelines/:slug/media", destination: `${BACKEND_URL}/api/timelines/:slug/media` },
        { source: "/api/timelines/:slug/media/search", destination: `${BACKEND_URL}/api/timelines/:slug/media/search` },
        { source: "/api/timelines/:slug/trash", destination: `${BACKEND_URL}/api/timelines/:slug/trash` },
        { source: "/api/media/:id", destination: `${BACKEND_URL}/api/media/:id` },
        { source: "/api/media/:id/file", destination: `${BACKEND_URL}/api/media/:id/file` },
        { source: "/api/media/:id/thumbnail", destination: `${BACKEND_URL}/api/media/:id/thumbnail` },
        { source: "/api/media/:id/restore", destination: `${BACKEND_URL}/api/media/:id/restore` },
      ],
    };
  },
};

export default nextConfig;
