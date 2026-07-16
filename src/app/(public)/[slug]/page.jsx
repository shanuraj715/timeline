import { notFound } from "next/navigation";
import { getPublicPage } from "@/lib/backendClient";
import { sanitizeContentHtml } from "@/lib/sanitizeContentHtml";
import { AnimatedDetails } from "@/components/public/animated-details";
import styles from "./page.module.scss";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const page = await getPublicPage(slug);
  if (!page) return {};
  return {
    title: page.seoTitle || page.title,
    description: page.seoDescription || undefined,
  };
}

export default async function PublicCmsPage({ params }) {
  const { slug } = await params;
  const page = await getPublicPage(slug);
  if (!page) notFound();

  const safeHtml = sanitizeContentHtml(page.content);

  return (
    <article className={styles.article}>
      {page.showTitle !== false && <h1 className={styles.title}>{page.title}</h1>}
      <div className={styles.content} data-cms-content dangerouslySetInnerHTML={{ __html: safeHtml }} />
      <AnimatedDetails selector="[data-cms-content]" />
    </article>
  );
}
