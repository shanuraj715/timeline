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
  Check,
  X as XIcon,
} from "lucide-react";
import { getPublicWhyChooseUs } from "@/lib/backendClient";
import { ThemeImage } from "@/components/shared/theme-image";
import { AnimatedDetails } from "@/components/public/animated-details";
import { Reveal } from "@/components/public/reveal";
import { Parallax } from "@/components/public/parallax";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import styles from "./page.module.scss";

// Fixed allowlist — kept in lockstep with timeline-backend's
// lib/validation/whyChooseUsContent.js (WHY_ICONS) and the admin panel's
// icon <Select> in timeline-admin/src/pages/WhyChooseUs.jsx.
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

const DEFAULT_TITLE = "Why MyTimelyne?";
const DEFAULT_DESCRIPTION =
  "See how MyTimelyne compares to Google Drive, OneDrive, and other cloud storage — private by default, organized automatically, built for your family's memories.";

export async function generateMetadata() {
  const content = await getPublicWhyChooseUs();
  const title = content?.seoTitle || DEFAULT_TITLE;
  const description = content?.seoDescription || DEFAULT_DESCRIPTION;

  return {
    title,
    description,
    // The root layout sets site-wide noindex — this route is a deliberate
    // exception, same as the homepage, so it has to override that
    // explicitly rather than inherit it.
    robots: { index: true, follow: true },
    openGraph: { title, description, type: "website" },
  };
}

// A cell value of exactly "Yes"/"No" renders as a check/cross icon so the
// common boolean case is scannable at a glance; anything else (e.g. "15GB
// free") renders as plain text, so free-form values keep working too.
function ComparisonValue({ value }) {
  const normalized = (value || "").trim().toLowerCase();
  if (normalized === "yes") {
    return (
      <span className={styles.valueYes}>
        <Check size={16} />
      </span>
    );
  }
  if (normalized === "no") {
    return (
      <span className={styles.valueNo}>
        <XIcon size={16} />
      </span>
    );
  }
  return <span className={styles.valueText}>{value || "—"}</span>;
}

function FaqAccordion({ items }) {
  return (
    <div className={styles.accordionList} data-why-accordion>
      {items.map((item, index) => (
        <details key={index} className={styles.accordionItem}>
          <summary className={styles.accordionSummary}>{item.question}</summary>
          <p className={styles.accordionAnswer}>{item.answer}</p>
        </details>
      ))}
    </div>
  );
}

// Shared by both "Reasons to choose us" and "Why couples choose us" — same
// icon/title/description(/image) card grid, just a different heading and
// item list. Each card fades/rises in with a small stagger as it scrolls
// into view (see components/public/reveal.jsx) rather than all appearing
// at once.
function ReasonsSection({ heading, subheading, items, className }) {
  if (items.length === 0) return null;
  return (
    <section className={className}>
      {(heading || subheading) && (
        <Reveal className={styles.sectionIntro}>
          {heading && <h2 className={styles.sectionHeading}>{heading}</h2>}
          {subheading && <p className={styles.sectionSubheading}>{subheading}</p>}
        </Reveal>
      )}
      <div className={styles.reasonsGrid}>
        {items.map((reason, index) => {
          const Icon = ICONS[reason.icon] || Sparkles;
          return (
            <Reveal key={index} delay={index * 0.08} className={styles.reasonCard}>
              <Parallax className={styles.reasonInner}>
                {reason.imageUrlLight ? (
                  <ThemeImage
                    lightSrc={reason.imageUrlLight}
                    darkSrc={reason.imageUrlDark}
                    imgClassName={styles.reasonImage}
                  />
                ) : (
                  <span className={styles.reasonIcon}>
                    <Icon size={20} />
                  </span>
                )}
                {reason.title && <h3 className={styles.reasonTitle}>{reason.title}</h3>}
                {reason.description && <p className={styles.reasonDescription}>{reason.description}</p>}
              </Parallax>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

export default async function WhyChooseUsPage() {
  const content = await getPublicWhyChooseUs();
  const hero = content?.hero || {};
  const reasons = content?.reasons || [];
  const couplesReasons = content?.couplesReasons || [];
  const competitors = content?.competitors || [];
  const comparisonRows = content?.comparisonRows || [];
  const cta = content?.cta || {};
  const usLabel = content?.comparisonUsLabel || "MyTimelyne";

  // Each tab is only shown once it actually has items — an admin who
  // hasn't filled in e.g. Pricing yet won't see an empty tab.
  const faqTabs = [
    { value: "security", label: "Security", heading: content?.securityHeading, subheading: content?.securitySubheading, items: content?.securityItems || [] },
    { value: "storage", label: "Storage", heading: content?.storageHeading, subheading: content?.storageSubheading, items: content?.storageItems || [] },
    { value: "privacy", label: "Privacy", heading: content?.privacyHeading, subheading: content?.privacySubheading, items: content?.privacyItems || [] },
    { value: "pricing", label: "Pricing", heading: content?.pricingHeading, subheading: content?.pricingSubheading, items: content?.pricingItems || [] },
    { value: "family", label: "Family & sharing", heading: content?.familyHeading, subheading: content?.familySubheading, items: content?.familyItems || [] },
  ].filter((tab) => tab.items.length > 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  };

  return (
    <div className={styles.page}>
      {/* eslint-disable-next-line react/no-danger */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className={styles.hero}>
        <Reveal className={styles.heroText} y={24}>
          {hero.eyebrow && <span className={styles.eyebrow}>{hero.eyebrow}</span>}
          {hero.heading && <h1 className={styles.heading}>{hero.heading}</h1>}
          {hero.subheading && <p className={styles.subheading}>{hero.subheading}</p>}
        </Reveal>
        {hero.imageUrlLight && (
          <Reveal className={styles.heroImageWrap} delay={0.15}>
            <ThemeImage lightSrc={hero.imageUrlLight} darkSrc={hero.imageUrlDark} imgClassName={styles.heroImage} />
          </Reveal>
        )}
      </section>

      <ReasonsSection
        heading={content?.reasonsHeading}
        subheading={content?.reasonsSubheading}
        items={reasons}
        className={styles.reasons}
      />

      <ReasonsSection
        heading={content?.couplesHeading}
        subheading={content?.couplesSubheading}
        items={couplesReasons}
        className={styles.reasons}
      />

      {comparisonRows.length > 0 && (
        <section className={styles.comparison}>
          {(content.comparisonHeading || content.comparisonSubheading) && (
            <Reveal className={styles.sectionIntro}>
              {content.comparisonHeading && <h2 className={styles.sectionHeading}>{content.comparisonHeading}</h2>}
              {content.comparisonSubheading && (
                <p className={styles.sectionSubheading}>{content.comparisonSubheading}</p>
              )}
            </Reveal>
          )}
          <Reveal delay={0.1} y={24}>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th className={styles.featureHeaderCell} />
                    <th className={styles.usHeaderCell}>
                      <span className={styles.platformName}>{usLabel}</span>
                    </th>
                    {competitors.map((competitor, index) => (
                      <th key={index} className={styles.headerCell}>
                        <span className={styles.logoChip}>
                          {competitor.logoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={competitor.logoUrl} alt={competitor.name} className={styles.logoImage} />
                          ) : (
                            <span className={styles.logoFallback}>{competitor.name?.[0]?.toUpperCase() || "?"}</span>
                          )}
                        </span>
                        <span className={styles.platformName}>{competitor.name}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {comparisonRows.map((row, index) => (
                    <tr key={index}>
                      <td className={styles.featureCell}>{row.label}</td>
                      <td className={styles.usCell}>
                        <ComparisonValue value={row.usValue} />
                      </td>
                      {row.competitorValues.map((value, ci) => (
                        <td key={ci} className={styles.valueCell}>
                          <ComparisonValue value={value} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </section>
      )}

      {faqTabs.length > 0 && (
        <Reveal className={styles.faq}>
          <Tabs defaultValue={faqTabs[0].value} className={styles.faqTabs}>
            <TabsList>
              {faqTabs.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {faqTabs.map((tab) => (
              <TabsContent key={tab.value} value={tab.value} forceMount>
                {(tab.heading || tab.subheading) && (
                  <div className={styles.sectionIntro}>
                    {tab.heading && <h2 className={styles.sectionHeading}>{tab.heading}</h2>}
                    {tab.subheading && <p className={styles.sectionSubheading}>{tab.subheading}</p>}
                  </div>
                )}
                <FaqAccordion items={tab.items} />
              </TabsContent>
            ))}
          </Tabs>
          {/* forceMount above keeps every pane's <details> in the DOM from
              the start (Radix just hides the inactive ones via
              tabs.module.scss's [data-state="inactive"] rule), so this
              single scan enhances every tab's accordion — without it, any
              tab you land on after the first would never get the animated
              expand/collapse. */}
          <AnimatedDetails selector="[data-why-accordion]" />
        </Reveal>
      )}

      {(cta.heading || cta.buttonLabel) && (
        <Reveal className={styles.closingCta} y={24}>
          <div className={styles.closingCtaInner}>
            {cta.heading && <h2 className={styles.closingCtaHeading}>{cta.heading}</h2>}
            {cta.subheading && <p className={styles.closingCtaSubheading}>{cta.subheading}</p>}
            {cta.buttonLabel && cta.buttonUrl && (
              <Link href={cta.buttonUrl} className={styles.closingCtaButton}>
                {cta.buttonLabel}
              </Link>
            )}
          </div>
        </Reveal>
      )}
    </div>
  );
}
