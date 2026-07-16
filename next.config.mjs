import path from "node:path";

// Content-Security-Policy lives in src/middleware.js instead of here — it
// needs a fresh per-request nonce for script-src (replacing what used to be
// 'unsafe-inline'), and this headers() config only runs once per route
// pattern at build/start time, not per request, so it has no way to vary
// the nonce. Every other static security header stays here.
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
];

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:4000";

const nextConfig = {
  reactStrictMode: true,
  eslint: {
    dirs: ["src"],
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
  // Backend split: every /api/* route now lives in the standalone backend
  // project (src/app/api/** was fully removed once the last route was
  // migrated), so this proxies the whole prefix rather than maintaining an
  // ever-growing explicit path list. The browser never sees the backend's
  // own origin: Next.js proxies the request server-side, so cookies/CSRF/
  // CSP all keep working exactly as if it were one project.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
};

export default nextConfig;
