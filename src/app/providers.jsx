"use client";

import { Toaster } from "sonner";
import NextTopLoader from "nextjs-toploader";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { BrandingProvider } from "@/components/providers/branding-provider";
import { AdsProvider } from "@/components/providers/ads-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { AuthProvider } from "@/components/providers/auth-provider";
import { UploadProvider } from "@/components/providers/upload-provider";
import { MaintenanceGate } from "@/components/providers/maintenance-gate";
import { PermissionRevalidator } from "@/components/providers/permission-revalidator";
import { ScrollToTop } from "@/components/providers/scroll-to-top";
import { GlobalUploadWidget } from "@/components/upload/global-upload-widget";
import { AdsenseLoader } from "@/components/shared/adsense-loader";

export function Providers({ branding, ads, initialUser, children }) {
  return (
    <ThemeProvider>
      <BrandingProvider branding={branding}>
        <AdsProvider ads={ads}>
          <QueryProvider>
            <AuthProvider initialUser={initialUser}>
              <UploadProvider>
                {/* Fires on every Link click / router.push, independent of what the
                    destination page does — gives instant feedback the moment a
                    navigation starts, which a per-page loading skeleton alone
                    can't (that only appears once the new route has started
                    rendering). */}
                <NextTopLoader color="#0a84ff" height={2.5} showSpinner={false} shadow="0 0 10px #0a84ff,0 0 5px #0a84ff" />
                <ScrollToTop />
                <MaintenanceGate>{children}</MaintenanceGate>
                <PermissionRevalidator />
                {/* Mounted once at the root (not per-page) so an in-progress
                    upload survives navigating away from the page that started it. */}
                <GlobalUploadWidget />
                {/* Loads the AdSense script exactly once, globally, rather than
                    per-<AdSlot> — see components/shared/adsense-loader.jsx. */}
                <AdsenseLoader />
                <Toaster position="bottom-left" richColors closeButton theme="system" />
              </UploadProvider>
            </AuthProvider>
          </QueryProvider>
        </AdsProvider>
      </BrandingProvider>
    </ThemeProvider>
  );
}
