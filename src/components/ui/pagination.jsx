import { ChevronLeft, ChevronRight, Loader2, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "@/components/ui/pagination.module.scss";

/**
 * Builds a compact page list with ellipsis gaps, e.g. for page 7 of 20:
 * [1, "…", 6, 7, 8, "…", 20]. Always keeps the first/last page and a
 * `siblings`-wide window around the current page visible.
 */
function getPageRange(current, total, siblings = 1) {
  const totalVisible = siblings * 2 + 5; // first + last + current + 2 ellipses worth of buffer
  if (total <= totalVisible) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const left = Math.max(current - siblings, 2);
  const right = Math.min(current + siblings, total - 1);
  const pages = [1];

  if (left > 2) pages.push("ellipsis-left");
  for (let p = left; p <= right; p++) pages.push(p);
  if (right < total - 1) pages.push("ellipsis-right");

  pages.push(total);
  return pages;
}

export function Pagination({ page, pageCount, onPageChange, isLoading, className }) {
  if (pageCount <= 1) return null;

  const pages = getPageRange(page, pageCount);

  return (
    <nav className={cn(styles.root, className)} aria-label="Pagination">
      <button
        type="button"
        className={styles.navButton}
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1 || isLoading}
        aria-label="Previous page"
      >
        <ChevronLeft size={16} />
      </button>

      {pages.map((p) =>
        typeof p === "number" ? (
          <button
            key={p}
            type="button"
            className={cn(styles.pageButton, p === page && styles.pageButtonActive)}
            aria-current={p === page ? "page" : undefined}
            disabled={isLoading}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ) : (
          <span key={p} className={styles.ellipsis}>
            <MoreHorizontal size={16} />
          </span>
        )
      )}

      <button
        type="button"
        className={styles.navButton}
        onClick={() => onPageChange(page + 1)}
        disabled={page >= pageCount || isLoading}
        aria-label="Next page"
      >
        <ChevronRight size={16} />
      </button>

      {isLoading && (
        <span className={styles.loader} aria-label="Loading page" role="status">
          <Loader2 size={16} />
        </span>
      )}
    </nav>
  );
}
