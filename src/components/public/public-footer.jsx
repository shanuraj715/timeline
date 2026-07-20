import Link from "next/link";
import { FooterLogo } from "@/components/shared/logo";
import { sanitizeContentHtml } from "@/lib/sanitizeContentHtml";
import styles from "./public-footer.module.scss";

const DEFAULT_TAGLINE = "A private, timeless home for your family's photos and videos.";

export function PublicFooter({ columns, branding }) {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand} data-align={branding?.footerAlign || "left"}>
          <FooterLogo />
          <p className={styles.tagline}>{branding?.footerTagline || DEFAULT_TAGLINE}</p>
        </div>
        {columns.map((column) => (
          <div key={column.id} className={styles.column}>
            <h3 className={styles.columnTitle}>{column.title}</h3>
            {column.contentType === "html" ? (
              <div
                className={styles.htmlContent}
                data-cms-content
                dangerouslySetInnerHTML={{ __html: sanitizeContentHtml(column.html) }}
              />
            ) : (
              <ul className={styles.linkList}>
                {column.links.map((link) => (
                  <li key={link.id}>
                    <Link href={link.url} target={link.openInNewTab ? "_blank" : undefined} className={styles.link}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      <div className={styles.bottom}>
        <p>
          © {new Date().getFullYear()} {branding?.siteName || "Timeline"}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
