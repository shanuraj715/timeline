import path from "node:path";

// script-src allows 'unsafe-inline' because a fully nonce-based CSP needs
// per-request nonce wiring through middleware into Next's own script tags,
// which risks silently breaking hydration app-wide if misconfigured. React
// escapes all rendered content by default, and the two places that use
// dangerouslySetInnerHTML ([slug]/page.jsx's CMS content, public-footer.jsx's
// HTML columns) both sanitize through sanitize-html first — so this CSP is
// defense-in-depth on top of an already-safe rendering path, not the only
// thing preventing XSS. A nonce-based strict-dynamic policy is documented
// as a future improvement.
//
// 'unsafe-eval' is added in development only — Next's dev-mode React
// Refresh / eval-based source maps require it; the production build does not.
const isDev = process.env.NODE_ENV !== "production";
// Razorpay's Checkout widget (the pricing page's buy-credits flow) needs its
// script allowed, its own iframe (for 3DS/other redirect flows), and XHR
// access to its API. Google reCAPTCHA v3 (login/register, only active when
// NEXT_PUBLIC_RECAPTCHA_SITE_KEY is set) needs its script + badge iframe.
// Everything else stays 'self'-only.
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https://*.razorpay.com",
  "media-src 'self' blob:",
  "font-src 'self'",
  "connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com",
  "frame-src https://api.razorpay.com https://checkout.razorpay.com https://www.google.com/recaptcha/",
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
