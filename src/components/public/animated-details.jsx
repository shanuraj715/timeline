"use client";

import { useEffect } from "react";

const DURATION = 200;
const EASING = "ease-out";

// Native <details>/<summary> snaps open/closed instantly — there's no CSS
// way to animate to/from `height: auto`. This progressively enhances every
// <details> under `selector` with a smooth height animation via the Web
// Animations API, intercepting the click that would normally toggle `open`
// and only flipping it once the animation finishes. Content itself stays
// plain server-rendered HTML (admin-authored, sanitized — no <script> is
// or ever will be in that allowlist), so this lives here as a separate
// client component instead.
export function AnimatedDetails({ selector }) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = document.querySelectorAll(`${selector} details`);
    const cleanups = [];
    items.forEach((details) => {
      const cleanup = enhance(details);
      if (cleanup) cleanups.push(cleanup);
    });
    return () => cleanups.forEach((fn) => fn());
  }, [selector]);

  return null;
}

function enhance(details) {
  const summary = details.querySelector("summary");
  if (!summary) return undefined;

  let animation = null;
  let isClosing = false;
  let isExpanding = false;

  function onClick(e) {
    e.preventDefault();
    details.style.overflow = "hidden";
    if (isClosing || !details.open) {
      openAndExpand();
    } else if (isExpanding || details.open) {
      shrink();
    }
  }

  function shrink() {
    isClosing = true;
    const startHeight = `${details.offsetHeight}px`;
    const endHeight = `${summary.offsetHeight}px`;
    animation?.cancel();
    animation = details.animate({ height: [startHeight, endHeight] }, { duration: DURATION, easing: EASING });
    animation.onfinish = () => onAnimationFinish(false);
    animation.oncancel = () => (isClosing = false);
  }

  function openAndExpand() {
    details.style.height = `${details.offsetHeight}px`;
    details.open = true;
    requestAnimationFrame(expand);
  }

  function expand() {
    isExpanding = true;
    const startHeight = `${details.offsetHeight}px`;
    const endHeight = `${details.scrollHeight}px`;
    animation?.cancel();
    animation = details.animate({ height: [startHeight, endHeight] }, { duration: DURATION, easing: EASING });
    animation.onfinish = () => onAnimationFinish(true);
    animation.oncancel = () => (isExpanding = false);
  }

  function onAnimationFinish(open) {
    details.open = open;
    animation = null;
    isClosing = false;
    isExpanding = false;
    details.style.height = "";
    details.style.overflow = "";
  }

  summary.addEventListener("click", onClick);
  return () => summary.removeEventListener("click", onClick);
}
