"use client";

import { useCallback, useRef, useState } from "react";

const DRAG_THRESHOLD = 4; // px of movement before a press counts as a drag, not a click

/**
 * Windows-Explorer-style rubber-band multi-select for a grid of tiles.
 * Spread `containerProps` onto the grid wrapper (it needs
 * `position: relative` for the marquee overlay's coordinates to line up)
 * and give every selectable tile inside `data-drag-select-id={id}`.
 * Render `selectionRect` (container-relative `{left, top, width, height}`,
 * or `null` when not dragging) as an absolutely-positioned overlay.
 *
 * - Press-and-drag beyond a small threshold draws the marquee and selects
 *   every tile it intersects — replacing the current selection, or adding
 *   to it if Ctrl/Cmd was already held when the drag started.
 * - A plain click (no meaningful movement) on a tile calls `onPreview(id)`
 *   and leaves the selection untouched — selecting is a drag/Ctrl action,
 *   not a click action.
 * - Ctrl/Cmd+click on a tile (no movement) toggles just that one tile.
 * - A plain click on empty space inside the container clears the selection.
 */
export function useRubberBandSelect({ selected, setSelected, onPreview }) {
  const containerRef = useRef(null);
  const dragRef = useRef(null);
  const [selectionRect, setSelectionRect] = useState(null);

  const onPointerMove = useCallback(
    (e) => {
      const drag = dragRef.current;
      const container = containerRef.current;
      if (!drag || !container) return;

      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      drag.moved = true;

      const left = Math.min(drag.startX, e.clientX);
      const top = Math.min(drag.startY, e.clientY);
      const right = Math.max(drag.startX, e.clientX);
      const bottom = Math.max(drag.startY, e.clientY);

      const containerRect = container.getBoundingClientRect();
      setSelectionRect({
        left: left - containerRect.left,
        top: top - containerRect.top,
        width: right - left,
        height: bottom - top,
      });

      const intersecting = new Set();
      for (const tile of drag.tiles) {
        const r = tile.rect;
        if (r.left < right && r.right > left && r.top < bottom && r.bottom > top) {
          intersecting.add(tile.id);
        }
      }

      if (drag.additive) {
        const next = new Set(drag.baseSelected);
        for (const id of intersecting) next.add(id);
        setSelected(next);
      } else {
        setSelected(intersecting);
      }
    },
    [setSelected]
  );

  const endDrag = useCallback(() => {
    const drag = dragRef.current;
    window.removeEventListener("pointermove", onPointerMove);
    dragRef.current = null;
    setSelectionRect(null);
    if (!drag) return;

    if (!drag.moved) {
      if (drag.pressedId) {
        if (drag.additive) {
          setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(drag.pressedId)) next.delete(drag.pressedId);
            else next.add(drag.pressedId);
            return next;
          });
        } else {
          onPreview?.(drag.pressedId);
        }
      } else if (!drag.additive) {
        setSelected(new Set());
      }
    }
  }, [onPointerMove, setSelected, onPreview]);

  const onPointerDown = useCallback(
    (e) => {
      if (e.button !== 0) return;
      const container = containerRef.current;
      if (!container) return;

      const pressedEl = e.target.closest("[data-drag-select-id]");
      const pressedId = pressedEl?.getAttribute("data-drag-select-id") ?? null;
      const additive = e.ctrlKey || e.metaKey;

      const tiles = Array.from(container.querySelectorAll("[data-drag-select-id]")).map((el) => ({
        id: el.getAttribute("data-drag-select-id"),
        rect: el.getBoundingClientRect(),
      }));

      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        additive,
        pressedId,
        moved: false,
        tiles,
        baseSelected: new Set(selected),
      };

      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", endDrag, { once: true });
      window.addEventListener("pointercancel", endDrag, { once: true });
    },
    [selected, onPointerMove, endDrag]
  );

  return { containerRef, onPointerDown, selectionRect };
}
