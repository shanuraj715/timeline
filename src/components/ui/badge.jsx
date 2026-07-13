import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";
import styles from "@/components/ui/badge.module.scss";

const badgeVariants = cva(styles.base, {
  variants: {
    variant: {
      default: styles.variantDefault,
      secondary: styles.variantSecondary,
      outline: styles.variantOutline,
      success: styles.variantSuccess,
      warning: styles.variantWarning,
      destructive: styles.variantDestructive,
    },
  },
  defaultVariants: { variant: "default" },
});

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
