import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import styles from "@/components/ui/textarea.module.scss";

export const Textarea = forwardRef(({ className, ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      className={cn(styles.textarea, className)}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";
