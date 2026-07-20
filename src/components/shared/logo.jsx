"use client";

import { GalleryHorizontalEnd } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBranding } from "@/components/providers/branding-provider";
import { ThemeImage } from "@/components/shared/theme-image";
import styles from "@/components/shared/logo.module.scss";

// Shared by Logo and FooterLogo below — both resolve to the same "icon+text
// or uploaded image" shape, just reading a different slice of branding
// (the header/everywhere-else fields vs. the footer's own independent set).
function renderMark({ mode, siteName, imageLight, imageDark, imageHeight, className, iconClassName }) {
  if (mode === "image" && imageLight) {
    return (
      <ThemeImage
        lightSrc={imageLight}
        darkSrc={imageDark}
        alt={siteName}
        className={className}
        imgClassName={cn(styles.logoImage, iconClassName)}
        imgStyle={{ height: imageHeight || 32 }}
      />
    );
  }

  return (
    <div className={cn(styles.wrapper, className)}>
      <span className={styles.iconBadge}>
        <GalleryHorizontalEnd className={cn(styles.icon, iconClassName)} strokeWidth={2.25} />
      </span>
      <span className={styles.wordmark}>{siteName}</span>
    </div>
  );
}

// Branding-aware — reads the admin-configured logo (icon + site name, or an
// uploaded image with an optional dark-mode variant) via useBranding(),
// itself fed once at the root layout (see app/layout.jsx,
// components/providers/branding-provider.jsx). Every one of this
// component's ~10 call sites across the app is unchanged; only the
// rendering here is new. Used everywhere EXCEPT the public footer, which
// has its own independent logo — see FooterLogo below.
export function Logo({ className, iconClassName }) {
  const branding = useBranding();
  return renderMark({
    mode: branding.logoMode,
    siteName: branding.siteName,
    imageLight: branding.logoImageLight,
    imageDark: branding.logoImageDark,
    imageHeight: branding.logoImageHeight,
    className,
    iconClassName,
  });
}

// The public footer's own brand mark — independently configurable from the
// header's Logo (own mode/image/height, see timeline-admin's Branding page)
// so a site can use, say, a compact icon in the header and a wordmark-style
// logo in the footer, or vice versa.
export function FooterLogo({ className, iconClassName }) {
  const branding = useBranding();
  return renderMark({
    mode: branding.footerLogoMode,
    siteName: branding.siteName,
    imageLight: branding.footerLogoImageLight,
    imageDark: branding.footerLogoImageDark,
    imageHeight: branding.footerLogoImageHeight,
    className,
    iconClassName,
  });
}
