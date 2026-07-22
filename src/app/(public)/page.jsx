import Link from "next/link";
import {
  Sparkles,
  ShieldCheck,
  Clock,
  Users,
  Heart,
  Globe,
  Zap,
  Layers,
  Lock,
  Camera,
  Cloud,
  Infinity as InfinityIcon,
} from "lucide-react";
import { getPublicHomepage } from "@/lib/backendClient";
import { cn } from "@/lib/utils";
import { ThemeImage } from "@/components/shared/theme-image";
import { HomepageScrollArt } from "@/components/public/homepage-scroll-art";
import { AdSlot } from "@/components/shared/ad-slot";
import { AdblockGate } from "@/components/shared/adblock-gate";
import styles from "./page.module.scss";

// Fixed allowlist — kept in lockstep with timeline-backend's
// lib/validation/homepageContent.js (HOMEPAGE_ICONS) and the admin panel's
// icon <Select> in timeline-admin/src/pages/Homepage.jsx.
const ICONS = {
  sparkles: Sparkles,
  shield: ShieldCheck,
  clock: Clock,
  users: Users,
  heart: Heart,
  globe: Globe,
  zap: Zap,
  layers: Layers,
  lock: Lock,
  camera: Camera,
  cloud: Cloud,
  infinity: InfinityIcon,
};

const DEFAULT_TITLE = "A private home for your family's memories";
const DEFAULT_DESCRIPTION =
  "A private, timeless home for your family's photos and videos — preserved in chronological order.";

export async function generateMetadata() {
  const homepage = await getPublicHomepage();
  const title = homepage?.seoTitle || DEFAULT_TITLE;
  const description = homepage?.seoDescription || DEFAULT_DESCRIPTION;

  return {
    title,
    description,
    // The root layout sets site-wide noindex (the app itself shouldn't be
    // crawled) — this route is the one deliberate exception, so it has to
    // override that explicitly rather than inherit it.
    robots: { index: true, follow: true },
    openGraph: { title, description, type: "website" },
  };
}

export default async function HomePage() {
  const homepage = await getPublicHomepage();
  const hero = homepage?.hero || {};
  const features = homepage?.features || [];
  const stats = homepage?.stats || [];
  const cta = homepage?.cta || {};

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "MyTimelyne",
    description: DEFAULT_DESCRIPTION,
  };

  return (
    <AdblockGate>
      <div className={styles.page}>
        {/* eslint-disable-next-line react/no-danger */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

        <div className={styles.blobs} aria-hidden="true">
          <span className={styles.blobOne} />
          <span className={styles.blobTwo} />
          <span className={styles.blobThree} />
        </div>

        <HomepageScrollArt />

        <section className={cn(styles.hero, hero.imageUrlLight && styles.heroSplit)}>
          <div className={styles.heroText}>
            {hero.eyebrow && <span className={styles.eyebrow}>{hero.eyebrow}</span>}
            {hero.heading && <h1 className={styles.heading}>{hero.heading}</h1>}
            {hero.subheading && <p className={styles.subheading}>{hero.subheading}</p>}
            {(hero.primaryCtaLabel || hero.secondaryCtaLabel) && (
              <div className={styles.heroActions}>
                {hero.primaryCtaLabel && hero.primaryCtaUrl && (
                  <Link href={hero.primaryCtaUrl} className={styles.ctaPrimary}>
                    {hero.primaryCtaLabel}
                  </Link>
                )}
                {hero.secondaryCtaLabel && hero.secondaryCtaUrl && (
                  <Link href={hero.secondaryCtaUrl} className={styles.ctaSecondary}>
                    {hero.secondaryCtaLabel}
                  </Link>
                )}
              </div>
            )}
          </div>
          {hero.imageUrlLight && (
            <div className={styles.heroImageWrap}>
              <ThemeImage lightSrc={hero.imageUrlLight} darkSrc={hero.imageUrlDark} imgClassName={styles.heroImage} />
            </div>
          )}
        </section>

        {/* AD: homepage_hero_bottom — see components/shared/ad-slot.jsx for the full placement map */}
        <AdSlot placement="homepage_hero_bottom" className={styles.adSlot} />

        {features.length > 0 && (
          <section className={styles.features}>
            {features.map((feature, index) => {
              const Icon = ICONS[feature.icon] || Sparkles;
              return (
                <div key={index} className={styles.featureCard}>
                  {feature.imageUrlLight ? (
                    <ThemeImage
                      lightSrc={feature.imageUrlLight}
                      darkSrc={feature.imageUrlDark}
                      imgClassName={styles.featureImage}
                    />
                  ) : (
                    <span className={styles.featureIcon}>
                      <Icon size={20} />
                    </span>
                  )}
                  {feature.title && <h3 className={styles.featureTitle}>{feature.title}</h3>}
                  {feature.description && <p className={styles.featureDescription}>{feature.description}</p>}
                </div>
              );
            })}
          </section>
        )}

        {stats.length > 0 && (
          <section className={styles.stats}>
            <div className={styles.statsInner}>
              {stats.map((stat, index) => (
                <div key={index} className={styles.stat}>
                  {stat.value && <span className={styles.statValue}>{stat.value}</span>}
                  {stat.label && <span className={styles.statLabel}>{stat.label}</span>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* AD: homepage_before_cta — see components/shared/ad-slot.jsx for the full placement map */}
        <AdSlot placement="homepage_before_cta" className={styles.adSlot} />

        {(cta.heading || cta.buttonLabel) && (
          <section className={styles.closingCta}>
            <div className={styles.closingCtaInner}>
              {cta.heading && <h2 className={styles.closingCtaHeading}>{cta.heading}</h2>}
              {cta.subheading && <p className={styles.closingCtaSubheading}>{cta.subheading}</p>}
              {cta.buttonLabel && cta.buttonUrl && (
                <Link href={cta.buttonUrl} className={styles.closingCtaButton}>
                  {cta.buttonLabel}
                </Link>
              )}
            </div>
          </section>
        )}
      </div>
    </AdblockGate>
  );
}
