import { Loader2 } from "lucide-react";
import styles from "@/components/shared/page-spinner.module.scss";

export function PageSpinner() {
  return (
    <div className={styles.wrapper}>
      <Loader2 size={24} className={styles.icon} />
    </div>
  );
}
