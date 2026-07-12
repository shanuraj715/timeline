import { Loader2 } from "lucide-react";

export function PageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-(--color-canvas) dark:bg-(--color-canvas-dark)">
      <Loader2 className="h-6 w-6 animate-spin text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)" />
    </div>
  );
}
