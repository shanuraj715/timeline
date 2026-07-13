import { forwardRef } from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";
import styles from "@/components/ui/switch.module.scss";

export const Switch = forwardRef(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root ref={ref} className={cn("peer", styles.root, className)} {...props}>
    <SwitchPrimitive.Thumb className={styles.thumb} />
  </SwitchPrimitive.Root>
));
Switch.displayName = "Switch";
