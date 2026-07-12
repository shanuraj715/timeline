import { GalleryHorizontalEnd } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, iconClassName }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-(--color-accent) text-white shadow-(--shadow-soft)">
        <GalleryHorizontalEnd className={cn("h-4.5 w-4.5", iconClassName)} strokeWidth={2.25} />
      </span>
      <span className="text-[17px] font-semibold tracking-tight">Timeline</span>
    </div>
  );
}
