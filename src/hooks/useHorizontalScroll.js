"use client";

import { useEffect, useRef } from "react";

/**
 * Wires up every non-touch way of moving a horizontal timeline:
 *  - mouse wheel / trackpad vertical scroll translated to horizontal pan
 *  - native trackpad horizontal scroll passes straight through
 *  - click-and-drag panning with the mouse
 *  - keyboard arrows / Home / End
 * Touch is deliberately left alone — native overflow-x scrolling already
 * gives the best swipe + momentum behavior on phones and tablets.
 */
export function useHorizontalScroll(ref, { step = 320 } = {}) {
  const drag = useRef({ active: false, startX: 0, startScrollLeft: 0, moved: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    function onWheel(e) {
      const horizontalIntent = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const delta = horizontalIntent ? e.deltaX : e.deltaY;
      if (delta === 0) return;
      e.preventDefault();
      el.scrollLeft += delta;
    }

    function onMouseDown(e) {
      if (e.button !== 0) return;
      drag.current = { active: true, startX: e.clientX, startScrollLeft: el.scrollLeft, moved: false };
      el.classList.add("cursor-grabbing");
    }

    function onMouseMove(e) {
      if (!drag.current.active) return;
      const dx = e.clientX - drag.current.startX;
      if (Math.abs(dx) > 4) drag.current.moved = true;
      el.scrollLeft = drag.current.startScrollLeft - dx;
    }

    function onMouseUp() {
      if (!drag.current.active) return;
      drag.current.active = false;
      el.classList.remove("cursor-grabbing");
      if (drag.current.moved) {
        // Swallow the click that follows a drag so it doesn't open whatever was under the cursor.
        const suppressClick = (ev) => {
          ev.stopPropagation();
          ev.preventDefault();
          window.removeEventListener("click", suppressClick, true);
        };
        window.addEventListener("click", suppressClick, true);
      }
    }

    function onKeyDown(e) {
      switch (e.key) {
        case "ArrowRight":
          el.scrollBy({ left: step, behavior: "smooth" });
          break;
        case "ArrowLeft":
          el.scrollBy({ left: -step, behavior: "smooth" });
          break;
        case "Home":
          el.scrollTo({ left: 0, behavior: "smooth" });
          break;
        case "End":
          el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
          break;
        default:
          return;
      }
      e.preventDefault();
    }

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    el.addEventListener("keydown", onKeyDown);

    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      el.removeEventListener("keydown", onKeyDown);
    };
  }, [ref, step]);
}
