import { GalleryHorizontalEnd } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "@/components/shared/logo.module.scss";

export function Logo({ className, iconClassName }) {
  return (
    <div className={cn(styles.wrapper, className)}>
      <span className={styles.iconBadge}>
        <GalleryHorizontalEnd className={cn(styles.icon, iconClassName)} strokeWidth={2.25} />
      </span>
      <span className={styles.wordmark}>Timeline</span>
    </div>
  );
}
