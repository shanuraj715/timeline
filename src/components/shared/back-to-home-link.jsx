import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import styles from "./back-to-home-link.module.scss";

// Fixed to the viewport (not the narrow centered auth card column) so it
// reads as "leave this flow" rather than another field in the form.
export function BackToHomeLink() {
  return (
    <Link href="/" className={styles.link}>
      <ArrowLeft size={16} />
      Back to home
    </Link>
  );
}
