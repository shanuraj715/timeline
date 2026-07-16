"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Content rendered via dangerouslySetInnerHTML (CMS pages, footer HTML
// blocks) is plain <a href="..."> tags, which always trigger a full browser
// navigation — only next/link's <Link> gets client-side routing, and a raw
// HTML string can't contain a React component. This intercepts clicks on
// same-origin links anywhere inside an element matching `selector`
// (skipping new-tab/modified clicks and external URLs, which should keep
// behaving like normal links) and routes them through the Next.js router
// instead, so following a link from one CMS page to another doesn't reload
// the whole site.
//
// A single delegated document-level listener (rather than one per content
// block) so mounting this once in the public layout covers every CMS
// content area — the page's own content div and every footer HTML column —
// without stacking up duplicate listeners.
export function InternalLinkRouter({ selector }) {
  const router = useRouter();

  useEffect(() => {
    function onClick(e) {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const anchor = e.target.closest("a");
      if (!anchor || !anchor.closest(selector)) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;

      let url;
      try {
        url = new URL(href, window.location.origin);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;

      e.preventDefault();
      router.push(`${url.pathname}${url.search}${url.hash}`);
    }

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [selector, router]);

  return null;
}
