"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cn } from "@/lib/utils";
import styles from "@/components/ui/tabs.module.scss";

export const Tabs = TabsPrimitive.Root;

function mergeRefs(...refs) {
  return (node) => {
    refs.forEach((ref) => {
      if (!ref) return;
      if (typeof ref === "function") ref(node);
      else ref.current = node;
    });
  };
}

// Renders a single pill that slides/resizes to match whichever trigger is
// currently active, instead of each trigger owning its own background —
// a per-trigger background can only ever pop in/out, it can't visually
// travel from the old selection to the new one. Position/size are measured
// off the DOM (offsetLeft/offsetWidth of the active trigger) rather than
// tracked via the `value` prop, since Radix already exposes the active
// trigger via `data-state="active"` and this way TabsList stays a drop-in
// wrapper with no extra wiring required at the `Tabs` call site.
export const TabsList = forwardRef(({ className, children, ...props }, ref) => {
  const listRef = useRef(null);
  const [indicator, setIndicator] = useState(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    function getActive() {
      return list.querySelector('[data-state="active"]');
    }

    function updateIndicator() {
      const active = getActive();
      setIndicator(active ? { left: active.offsetLeft, width: active.offsetWidth } : null);
    }

    // .list scrolls horizontally on narrow viewports (see tabs.module.scss)
    // — without this, selecting a tab that's only partially visible at the
    // scrolled-in edge (a real case on mobile, where several of these tabs
    // don't fit at once) left it selected but still half-cut-off instead of
    // bringing it into view the way a native app's tab strip would.
    // block: "nearest" keeps this from ever trying to scroll the page
    // itself vertically — only .list's own horizontal scroll moves.
    function scrollActiveIntoView(smooth) {
      getActive()?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", inline: "center", block: "nearest" });
    }

    updateIndicator();
    scrollActiveIntoView(false); // instant on mount, e.g. a URL hash landing straight on a later tab

    function onActiveChange() {
      updateIndicator();
      scrollActiveIntoView(true);
    }

    const observer = new MutationObserver(onActiveChange);
    observer.observe(list, { attributes: true, attributeFilter: ["data-state"], subtree: true });

    // Resize only ever needs to reposition the indicator pill, not re-scroll
    // to center the active tab — that's specifically an active-tab-changed
    // action, so it stays on the MutationObserver above only.
    const resizeObserver = new ResizeObserver(updateIndicator);
    resizeObserver.observe(list);

    return () => {
      observer.disconnect();
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <TabsPrimitive.List ref={mergeRefs(ref, listRef)} className={cn(styles.list, className)} {...props}>
      {indicator && (
        <span
          className={styles.indicator}
          aria-hidden="true"
          style={{ transform: `translateX(${indicator.left}px)`, width: indicator.width }}
        />
      )}
      {children}
    </TabsPrimitive.List>
  );
});
TabsList.displayName = "TabsList";

export const TabsTrigger = forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger ref={ref} className={cn(styles.trigger, className)} {...props} />
));
TabsTrigger.displayName = "TabsTrigger";

export const TabsContent = forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.Content ref={ref} className={cn(styles.content, className)} {...props} />
));
TabsContent.displayName = "TabsContent";
