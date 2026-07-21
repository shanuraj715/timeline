import { notFound } from "next/navigation";
import { getPublicPage } from "@/lib/backendClient";
import { sanitizeContentHtml } from "@/lib/sanitizeContentHtml";
import { AnimatedDetails } from "@/components/public/animated-details";
import { AdSlot } from "@/components/shared/ad-slot";
import { AdblockGate } from "@/components/shared/adblock-gate";
import styles from "./page.module.scss";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const page = await getPublicPage(slug);
  if (!page) return {};
  return {
    title: page.seoTitle || page.title,
    description: page.seoDescription || undefined,
    // The root layout sets site-wide noindex — this route is a deliberate
    // exception, same as / and /why-mytimelyne, so it has to override that
    // explicitly rather than inherit it.
    robots: { index: true, follow: true },
  };
}

export default async function PublicCmsPage({ params }) {
  const { slug } = await params;
  const page = await getPublicPage(slug);
  if (!page) notFound();

  const safeHtml = sanitizeContentHtml(page.content);

  return (
    <AdblockGate>
      <article className={styles.article}>
        {page.showTitle !== false && <h1 className={styles.title}>{page.title}</h1>}
        <div className={styles.content} data-cms-content dangerouslySetInnerHTML={{ __html: safeHtml }} />
        <AnimatedDetails selector="[data-cms-content]" />
        {/* AD: cms_page_bottom — see components/shared/ad-slot.jsx for the full placement map */}
        <AdSlot placement="cms_page_bottom" className={styles.adSlot} />
      </article>

      {/* AD: cms_page_rail_left/right — docked to the viewport edges, desktop-only
          by default (see components/shared/ad-slot.jsx). */}
      <AdSlot placement="cms_page_rail_left" className={styles.adRailLeft} />
      <AdSlot placement="cms_page_rail_right" className={styles.adRailRight} />
    </AdblockGate>
  );
}
