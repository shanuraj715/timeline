"use client";

import { useCallback, useRef } from "react";

/**
 * Photo-grid-style drag-to-select: press on a tile and drag across others
 * to paint them into (or out of) the selection, the same way Google/Apple
 * Photos work on desktop. Replaces per-tile onClick entirely (pointerdown
 * already covers a plain click, since a press+release with no movement
 * never crosses into another tile).
 *
 * Deliberately does NOT rely on `pointerenter` firing on each tile as the
 * pointer passes over it — pressing down on a native form control (e.g. a
 * <button>) makes some browsers keep routing subsequent pointer events to
 * that originally-pressed element instead of whatever's actually under the
 * cursor, so sibling tiles' own pointerenter handlers can silently never
 * fire. Instead this tracks `pointermove` at the window level (which still
 * bubbles there regardless of any such redirect) and does its own
 * geometric hit-testing via `elementFromPoint`, which reports the real
 * element under the cursor independent of event targeting/capture.
 *
 * Each selectable tile must carry `data-drag-select-id={id}` for the
 * hit-testing to find it.
 *
 * `selected` is the current Set<id>; `setSelected` is its setter.
 */
export function useDragSelect(selected, setSelected) {
  const dragRef = useRef(null); // { adding: boolean, visited: Set<id> } while a drag is in progress

  const applyToId = useCallback(
    (id, adding) => {
      setSelected((prev) => {
        if (prev.has(id) === adding) return prev;
        const next = new Set(prev);
        if (adding) next.add(id);
        else next.delete(id);
        return next;
      });
    },
    [setSelected]
  );

  const onPointerMove = useCallback(
    (e) => {
      const drag = dragRef.current;
      if (!drag) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const tile = el?.closest("[data-drag-select-id]");
      if (!tile) return;
      const id = tile.getAttribute("data-drag-select-id");
      if (drag.visited.has(id)) return;
      drag.visited.add(id);
      applyToId(id, drag.adding);
    },
    [applyToId]
  );

  const onPointerUp = useCallback(() => {
    dragRef.current = null;
    window.removeEventListener("pointermove", onPointerMove);
  }, [onPointerMove]);

  const onItemPointerDown = useCallback(
    (id) => (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const adding = !selected.has(id);
      dragRef.current = { adding, visited: new Set([id]) };
      applyToId(id, adding);
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp, { once: true });
      window.addEventListener("pointercancel", onPointerUp, { once: true });
    },
    [selected, applyToId, onPointerMove, onPointerUp]
  );

  return { onItemPointerDown };
}
