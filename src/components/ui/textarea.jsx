import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export const Textarea = forwardRef(({ className, ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      className={cn(
        "flex min-h-24 w-full rounded-xl border border-black/10 dark:border-white/15 bg-white/60 dark:bg-white/5 px-4 py-3 text-sm text-(--color-ink) dark:text-(--color-ink-dark) placeholder:text-(--color-ink-muted) dark:text-(--color-ink-muted-dark) transition-colors duration-150 outline-none focus:border-(--color-accent) focus:ring-2 focus:ring-(--color-accent)/20 disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";
