import { forwardRef } from "react";
import * as TogglePrimitive from "@radix-ui/react-toggle";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";
import styles from "@/components/ui/toggle.module.scss";

const toggleVariants = cva(styles.base, {
  variants: {
    size: {
      default: styles.sizeDefault,
      sm: styles.sizeSm,
    },
    variant: {
      icon: styles.variantIcon,
      // For toggles that render an icon + text label — width follows content instead of the icon-only square default.
      label: styles.variantLabel,
    },
  },
  defaultVariants: { size: "default", variant: "icon" },
});

export const Toggle = forwardRef(({ className, size, variant, ...props }, ref) => (
  <TogglePrimitive.Root ref={ref} className={cn(toggleVariants({ size, variant }), className)} {...props} />
));
Toggle.displayName = "Toggle";
