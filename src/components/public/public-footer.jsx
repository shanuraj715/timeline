import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { sanitizeContentHtml } from "@/lib/sanitizeContentHtml";
import styles from "./public-footer.module.scss";

export function PublicFooter({ columns }) {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Logo />
          <p className={styles.tagline}>A private, timeless home for your family's photos and videos.</p>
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
        <p>© {new Date().getFullYear()} Timeline. All rights reserved.</p>
      </div>
    </footer>
  );
}
