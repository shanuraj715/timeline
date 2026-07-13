import { cn } from "@/lib/utils";
import styles from "@/components/ui/skeleton.module.scss";

export function Skeleton({ className, ...props }) {
  return (
    <div
      className={cn(styles.skeleton, className)}
      {...props}
    />
  );
}
