import { forwardRef } from "react";
import * as TogglePrimitive from "@radix-ui/react-toggle";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const toggleVariants = cva(
  "inline-flex items-center justify-center gap-1.5 rounded-full text-sm font-medium transition-colors hover:bg-black/5 dark:hover:bg-white/10 data-[state=on]:bg-(--color-accent-soft) dark:data-[state=on]:bg-(--color-accent-soft-dark) data-[state=on]:text-(--color-accent) disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      size: {
        default: "h-10 w-10 px-2.5",
        sm: "h-8 w-8 px-2",
      },
      variant: {
        icon: "",
        // For toggles that render an icon + text label — width follows content instead of the icon-only square default.
        label: "w-auto",
      },
    },
    defaultVariants: { size: "default", variant: "icon" },
  }
);

export const Toggle = forwardRef(({ className, size, variant, ...props }, ref) => (
  <TogglePrimitive.Root ref={ref} className={cn(toggleVariants({ size, variant }), className)} {...props} />
));
Toggle.displayName = "Toggle";
