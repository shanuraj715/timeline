"use client";

import { useCallback, useRef } from "react";

/**
 * Photo-grid-style drag-to-select: press on a tile and drag across others
 * to paint them into (or out of) the selection, the same way Google/Apple
 * Photos work on desktop — not a rubber-band rectangle over empty space.
 * Replaces per-tile onClick entirely (pointerdown already covers a plain
 * click, since a press+release with no movement never visits another
 * tile) so a click and a drag can't double-toggle the same tile.
 *
 * `selected` is the current Set<id>; `setSelected` is its setter.
 */
export function useDragSelect(selected, setSelected) {
  const dragRef = useRef(null); // { adding: boolean } while a drag is in progress

  const onItemPointerDown = useCallback(
    (id) => (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const adding = !selected.has(id);
      dragRef.current = { adding };
      setSelected((prev) => {
        const next = new Set(prev);
        if (adding) next.add(id);
        else next.delete(id);
        return next;
      });
      window.addEventListener("pointerup", onPointerUp, { once: true });
      window.addEventListener("pointercancel", onPointerUp, { once: true });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selected, setSelected]
  );

  const onItemPointerEnter = useCallback(
    (id) => () => {
      const drag = dragRef.current;
      if (!drag) return;
      setSelected((prev) => {
        if (drag.adding === prev.has(id)) return prev;
        const next = new Set(prev);
        if (drag.adding) next.add(id);
        else next.delete(id);
        return next;
      });
    },
    [setSelected]
  );

  function onPointerUp() {
    dragRef.current = null;
  }

  return { onItemPointerDown, onItemPointerEnter };
}
