import { notFound } from "next/navigation";
import sanitizeHtml from "sanitize-html";
import { getPublicPage } from "@/lib/backendClient";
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

const ALLOWED_TAGS = [
  "h1", "h2", "h3", "p", "br", "strong", "em", "u", "s", "a",
  "ul", "ol", "li", "blockquote", "code", "pre",
];

export default async function PublicCmsPage({ params }) {
  const { slug } = await params;
  const page = await getPublicPage(slug);
  if (!page) notFound();

  // Content is HTML authored in the admin panel's rich text editor
  // (superadmin-only). Sanitized anyway as defense-in-depth against a
  // compromised admin account or an editor bug, not because the author
  // is untrusted. sanitize-html (not DOMPurify) because it's pure JS with
  // no jsdom dependency — jsdom's current release has a broken CJS/ESM
  // transitive dependency chain that crashes under Next's server runtime.
  const safeHtml = sanitizeHtml(page.content, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: { a: ["href", "target", "rel"] },
  });

  return (
    <article className={styles.article}>
      <h1 className={styles.title}>{page.title}</h1>
      <div className={styles.content} dangerouslySetInnerHTML={{ __html: safeHtml }} />
    </article>
  );
}
