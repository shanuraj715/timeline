"use client";

import { Toaster } from "sonner";
import NextTopLoader from "nextjs-toploader";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { BrandingProvider } from "@/components/providers/branding-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { AuthProvider } from "@/components/providers/auth-provider";
import { UploadProvider } from "@/components/providers/upload-provider";
import { MaintenanceGate } from "@/components/providers/maintenance-gate";
import { PermissionRevalidator } from "@/components/providers/permission-revalidator";
import { GlobalUploadWidget } from "@/components/upload/global-upload-widget";

export function Providers({ branding, children }) {
  return (
    <ThemeProvider>
      <BrandingProvider branding={branding}>
        <QueryProvider>
          <AuthProvider>
            <UploadProvider>
              {/* Fires on every Link click / router.push, independent of what the
                  destination page does — gives instant feedback the moment a
                  navigation starts, which a per-page loading skeleton alone
                  can't (that only appears once the new route has started
                  rendering). */}
              <NextTopLoader color="#0a84ff" height={2.5} showSpinner={false} shadow="0 0 10px #0a84ff,0 0 5px #0a84ff" />
              <MaintenanceGate>{children}</MaintenanceGate>
              <PermissionRevalidator />
              {/* Mounted once at the root (not per-page) so an in-progress
                  upload survives navigating away from the page that started it. */}
              <GlobalUploadWidget />
              <Toaster position="bottom-left" richColors closeButton theme="system" />
            </UploadProvider>
          </AuthProvider>
        </QueryProvider>
      </BrandingProvider>
    </ThemeProvider>
  );
}
