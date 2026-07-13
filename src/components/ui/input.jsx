import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import styles from "@/components/ui/input.module.scss";

export const Input = forwardRef(({ className, type = "text", ...props }, ref) => {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(styles.input, className)}
      {...props}
    />
  );
});
Input.displayName = "Input";
