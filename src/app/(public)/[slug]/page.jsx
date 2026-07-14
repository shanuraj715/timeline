import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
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

export default async function PublicCmsPage({ params }) {
  const { slug } = await params;
  const page = await getPublicPage(slug);
  if (!page) notFound();

  return (
    <article className={styles.article}>
      <h1 className={styles.title}>{page.title}</h1>
      <div className={styles.content}>
        <ReactMarkdown>{page.content}</ReactMarkdown>
      </div>
    </article>
  );
}
