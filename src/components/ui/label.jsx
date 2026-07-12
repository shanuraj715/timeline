import { forwardRef } from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cn } from "@/lib/utils";

export const Label = forwardRef(({ className, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(
      "text-[13px] font-medium text-(--color-ink-muted) dark:text-(--color-ink-muted-dark) select-none",
      className
    )}
    {...props}
  />
));
Label.displayName = "Label";
