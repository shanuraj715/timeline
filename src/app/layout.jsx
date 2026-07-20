import { Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { Providers } from "./providers";
import { getPublicBranding, getPublicAds } from "@/lib/backendClient";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata = {
  title: {
    default: "Timeline",
    template: "%s · Timeline",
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
  const [branding, ads] = await Promise.all([getPublicBranding(), getPublicAds()]);

  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body>
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        <Providers branding={branding} ads={ads}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
