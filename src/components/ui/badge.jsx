import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-(--color-accent-soft) dark:bg-(--color-accent-soft-dark) text-(--color-accent)",
        secondary: "bg-black/5 dark:bg-white/10 text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)",
        outline: "border border-black/10 dark:border-white/15 text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)",
        success: "bg-(--color-success)/15 text-(--color-success)",
        warning: "bg-(--color-warning)/15 text-(--color-warning)",
        destructive: "bg-(--color-danger)/15 text-(--color-danger)",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
