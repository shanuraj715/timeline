"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const DRAG_THRESHOLD = 4; // px of movement before a mouse press counts as a drag, not a click
const TOUCH_MOVE_THRESHOLD = 10; // px of movement before a touch counts as a scroll, not a tap/long-press
const LONG_PRESS_MS = 500;

/**
 * Windows-Explorer-style rubber-band multi-select for a grid of tiles, for
 * mouse/pen input. Touch gets an entirely different interaction instead of
 * the same drag: a touch-drag is how someone scrolls the page, so treating
 * it as a marquee-select would fight (and normally win against) the
 * browser's own scrolling. So for `pointerType === "touch"` this becomes
 * long-press-to-enter-selection-mode, then plain taps toggle items — a
 * touch move past a small threshold always cancels back to "this is just a
 * scroll" and touches this hook's state not at all.
 *
 * Spread `containerProps` onto the grid wrapper (it needs
 * `position: relative` for the marquee overlay's coordinates to line up)
 * and give every selectable tile inside `data-drag-select-id={id}`.
 * Render `selectionRect` (container-relative `{left, top, width, height}`,
 * or `null` when not dragging — always null for touch) as an absolutely
 * -positioned overlay.
 *
 * Mouse/pen:
 * - Press-and-drag beyond a small threshold draws the marquee and selects
 *   every tile it intersects — replacing the current selection, or adding
 *   to it if Ctrl/Cmd was already held when the drag started.
 * - A plain click (no meaningful movement) on a tile calls `onPreview(id)`
 *   and leaves the selection untouched — selecting is a drag/Ctrl action,
 *   not a click action.
 * - Ctrl/Cmd+click on a tile (no movement) toggles just that one tile.
 * - A plain click on empty space inside the container clears the selection.
 *
 * Touch:
 * - A tap (no long-press, no selection active yet) calls `onPreview(id)`.
 * - A long-press on a tile adds it to the selection, entering "selection
 *   mode" — nothing else about the page changes, scrolling still works
 *   exactly as before.
 * - Once selection mode is active (anything selected), a plain tap on
 *   another tile toggles it instead of opening the preview.
 * - A plain tap on empty space while selection mode is active clears it.
 * - Any real move (a scroll) cancels a pending long-press and is otherwise
 *   ignored entirely — never turns into a selection change.
 */
export function useRubberBandSelect({ selected, setSelected, onPreview }) {
  const containerRef = useRef(null);
  const dragRef = useRef(null);
  const listenersRef = useRef(null);
  const [selectionRect, setSelectionRect] = useState(null);

  const clearLongPressTimer = useCallback(() => {
    const drag = dragRef.current;
    if (drag?.longPressTimer) {
      clearTimeout(drag.longPressTimer);
      drag.longPressTimer = null;
    }
  }, []);

  // Tracks whichever pointermove/pointerup/pointercancel handlers are
  // currently attached to `window` (if any), so they can be removed by
  // reference on unmount even mid-drag — e.g. a route change while the
  // user is still holding the mouse button down. Without this, those
  // listeners (and the closures they hold over this render's setSelected/
  // onPreview) would otherwise only ever get cleaned up by pointerup/
  // pointercancel actually firing, which isn't guaranteed.
  const detachWindowListeners = useCallback(() => {
    const l = listenersRef.current;
    if (!l) return;
    window.removeEventListener("pointermove", l.onMove);
    window.removeEventListener("pointerup", l.onUp);
    window.removeEventListener("pointercancel", l.onCancel);
    listenersRef.current = null;
  }, []);

  useEffect(
    () => () => {
      clearLongPressTimer();
      detachWindowListeners();
    },
    [clearLongPressTimer, detachWindowListeners]
  );

  const onPointerMove = useCallback(
    (e) => {
      const drag = dragRef.current;
      const container = containerRef.current;
      if (!drag || !container) return;

      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;

      if (drag.isTouch) {
        // Real movement means this is a scroll, not a long-press — cancel
        // the timer and never touch selection state or the marquee for
        // touch at all, so native scrolling is completely unaffected.
        if (!drag.moved && Math.hypot(dx, dy) >= TOUCH_MOVE_THRESHOLD) {
          drag.moved = true;
          clearLongPressTimer();
        }
        return;
      }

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
    [setSelected, clearLongPressTimer]
  );

  const endDrag = useCallback(() => {
    const drag = dragRef.current;
    clearLongPressTimer();
    detachWindowListeners();
    dragRef.current = null;
    if (!drag) return;

    if (drag.isTouch) {
      // The long-press already did its job (added pressedId to the
      // selection) the moment its timer fired, while the finger was still
      // down — nothing left to do now that it's lifted.
      if (drag.longPressFired || drag.moved) return;

      if (drag.pressedId) {
        if (drag.baseSelected.size > 0) {
          // Selection mode was already active when this tap started — a
          // plain tap toggles, same as Ctrl/Cmd+click does for mouse.
          setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(drag.pressedId)) next.delete(drag.pressedId);
            else next.add(drag.pressedId);
            return next;
          });
        } else {
          onPreview?.(drag.pressedId);
        }
      } else if (drag.baseSelected.size > 0) {
        setSelected(new Set());
      }
      return;
    }

    setSelectionRect(null);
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
  }, [clearLongPressTimer, detachWindowListeners, setSelected, onPreview]);

  const onPointerDown = useCallback(
    (e) => {
      if (e.button !== 0) return;
      const container = containerRef.current;
      if (!container) return;

      const pressedEl = e.target.closest("[data-drag-select-id]");
      const pressedId = pressedEl?.getAttribute("data-drag-select-id") ?? null;

      if (e.pointerType === "touch") {
        const drag = {
          isTouch: true,
          startX: e.clientX,
          startY: e.clientY,
          pressedId,
          moved: false,
          longPressFired: false,
          longPressTimer: null,
          baseSelected: new Set(selected),
        };
        dragRef.current = drag;

        if (pressedId) {
          drag.longPressTimer = setTimeout(() => {
            if (dragRef.current !== drag || drag.moved) return;
            drag.longPressFired = true;
            setSelected((prev) => new Set(prev).add(pressedId));
          }, LONG_PRESS_MS);
        }

        detachWindowListeners();
        window.addEventListener("pointermove", onPointerMove);
        window.addEventListener("pointerup", endDrag, { once: true });
        window.addEventListener("pointercancel", endDrag, { once: true });
        listenersRef.current = { onMove: onPointerMove, onUp: endDrag, onCancel: endDrag };
        return;
      }

      const additive = e.ctrlKey || e.metaKey;
      const tiles = Array.from(container.querySelectorAll("[data-drag-select-id]")).map((el) => ({
        id: el.getAttribute("data-drag-select-id"),
        rect: el.getBoundingClientRect(),
      }));

      dragRef.current = {
        isTouch: false,
        startX: e.clientX,
        startY: e.clientY,
        additive,
        pressedId,
        moved: false,
        tiles,
        baseSelected: new Set(selected),
      };

      detachWindowListeners();
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", endDrag, { once: true });
      window.addEventListener("pointercancel", endDrag, { once: true });
      listenersRef.current = { onMove: onPointerMove, onUp: endDrag, onCancel: endDrag };
    },
    [selected, onPointerMove, endDrag, detachWindowListeners, setSelected]
  );

  return { containerRef, onPointerDown, selectionRect };
}
