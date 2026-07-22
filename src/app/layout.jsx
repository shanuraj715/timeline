import { Inter } from "next/font/google";
import { headers } from "next/headers";
import Script from "next/script";
import "./globals.css";
import { Providers } from "./providers";
import { getPublicBranding, getPublicAds, getPublicAnalytics, getCurrentUserFromBackend } from "@/lib/backendClient";

// Re-checked here, right before interpolating into an inline <script> —
// the public backend route already only ever emits a validated ID (see
// routes/analyticsSettings.js), but a value this close to raw JS gets a
// defense-in-depth check rather than trusting it transitively.
const GA_ID_PATTERN = /^G-[A-Z0-9]+$/;

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata = {
  title: {
    default: "MyTimelyne",
    template: "%s · MyTimelyne",
  },
  description:
    "A private, timeless home for your family's photos and videos — preserved in chronological order.",
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfbfd" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

// Resolves the theme and stamps data-theme onto <html> before the page
// paints — without this, the theme flips visibly right after hydration
// (and, worse, every element styled with Tailwind's dark: variant would
// render with the wrong colors for that first frame). Runs before any other
// script per strategy="beforeInteractive"; kept in sync with the resolution
// logic in components/providers/theme-provider.jsx.
const THEME_INIT_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem("timeline-theme");
    var theme = stored === "light" || stored === "dark"
      ? stored
      : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {}
})();
`;

export default async function RootLayout({ children }) {
  // Fetched once here (not per-page) so every one of Logo's ~10 call sites
  // across the app gets it via BrandingProvider/useBranding() instead of
  // each needing its own fetch — see components/providers/branding-provider.jsx.
  // `ads` is fetched the same way for every <AdSlot>/<AdblockGate> — see
  // components/providers/ads-provider.jsx.
  // getCurrentUserFromBackend() is also called by the (app)/(public) layouts
  // further down the tree for their own route-protection logic — Next's
  // automatic fetch request memoization dedupes identical fetches within a
  // single render pass, so this doesn't add a second real network round
  // trip. Seeding AuthProvider with this means the header's UserMenu (see
  // components/shared/user-menu.jsx) already knows the user on first paint
  // instead of rendering signed-out for a moment until its own client-side
  // /api/auth/me call resolves — that flash was easy to mistake for "the
  // avatar is missing."
  const [branding, ads, analytics, initialUser] = await Promise.all([
    getPublicBranding(),
    getPublicAds(),
    getPublicAnalytics(),
    getCurrentUserFromBackend(),
  ]);
  // Next's own auto-nonce-detection (see middleware.js's CSP comment) only
  // covers Next's own framework-injected scripts, not hand-authored ones —
  // this has to be read and passed explicitly.
  const nonce = (await headers()).get("x-nonce");
  const gaEnabled = analytics.enabled && GA_ID_PATTERN.test(analytics.measurementId || "");

  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body>
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        {gaEnabled && (
          <>
            <Script
              id="ga-loader"
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(analytics.measurementId)}`}
              strategy="afterInteractive"
              nonce={nonce}
            />
            <Script id="ga-init" strategy="afterInteractive" nonce={nonce}>
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${analytics.measurementId}');`}
            </Script>
          </>
        )}
        <Providers branding={branding} ads={ads} initialUser={initialUser}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
