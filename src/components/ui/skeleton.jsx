import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }) {
  return (
    <div
      className={cn("animate-pulse rounded-lg bg-black/6 dark:bg-white/8", className)}
      {...props}
    />
  );
}
