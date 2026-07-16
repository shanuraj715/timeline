import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import styles from "@/components/ui/input.module.scss";

// `icon` is optional and backward compatible — existing call sites that
// don't pass it render exactly the bare <input> they always did. When
// passed, `className` styles the wrapping container (not the input itself,
// which now sits behind the icon) — `inputClassName` reaches the actual
// <input> in that case instead, e.g. for a password field that also needs
// its own right-padding to clear a show/hide toggle button.
export const Input = forwardRef(({ className, inputClassName, type = "text", icon, ...props }, ref) => {
  if (icon) {
    return (
      <div className={cn(styles.wrapper, className)}>
        <span className={styles.iconSlot} aria-hidden="true">
          {icon}
        </span>
        <input ref={ref} type={type} className={cn(styles.input, styles.inputWithIcon, inputClassName)} {...props} />
      </div>
    );
  }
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
