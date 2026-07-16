// Connector-line rendering, keyed by Theme.edgeStyle. "line" is a plain
// solid fill (thickness is its only distinction, via EDGE_THICKNESS below);
// "dashed"/"dotted" need a repeating-gradient pattern instead of a flat
// color; "ribbon" needs a satin-sheen gradient *across* its own thickness
// (dark edges, bright highlight center) or a thick bar just reads as a fat
// line, not a ribbon. All are generated per direction since a rail can be
// horizontal (day-node's .rail) or vertical (day-node's .stem,
// vertical-timeline's .rail).
//
// The color inside each gradient is `var(--theme-edge-color, currentColor)`
// — literal CSS text, resolved at use time, not baked in here — so an
// explicit theme color still wins, and an unset one falls through to
// `currentColor`, which day-node.module.scss/vertical-timeline.module.scss
// set as a light/dark-aware fallback carrier on the same element. That's
// what lets one JS-generated string stay correct in both modes without
// this file needing to know which mode is active.
const EDGE_THICKNESS = { line: 1, ribbon: 7, dashed: 1, dotted: 1 };

const DASH_PATTERN = {
  dashed: "0 6px, transparent 6px 12px",
  dotted: "0 2px, transparent 2px 6px",
};

// A rail's sheen has to run *across* its thickness, not along its length —
// the opposite axis from the direction passed in (which is the rail's own
// long axis, used for the dashed/dotted repeat spacing).
const PERPENDICULAR = { "to right": "to bottom", "to bottom": "to right" };

export function edgeThickness(edgeStyle) {
  return `${EDGE_THICKNESS[edgeStyle] ?? 1}px`;
}

/** direction: "to right" (horizontal rails) or "to bottom" (vertical rails/stems). Returns undefined for "line" — the caller should omit the CSS var entirely so its var() fallback chain (plain color) applies instead. */
export function edgeFill(edgeStyle, direction) {
  if (edgeStyle === "ribbon") {
    const sheenDirection = PERPENDICULAR[direction] || "to bottom";
    const c = "var(--theme-edge-color, currentColor)";
    return (
      `linear-gradient(${sheenDirection}, ` +
      `color-mix(in srgb, ${c} 60%, black) 0%, ` +
      `${c} 22%, ` +
      `color-mix(in srgb, ${c} 45%, white) 50%, ` +
      `${c} 78%, ` +
      `color-mix(in srgb, ${c} 60%, black) 100%)`
    );
  }
  const pattern = DASH_PATTERN[edgeStyle];
  if (!pattern) return undefined;
  return `repeating-linear-gradient(${direction}, var(--theme-edge-color, currentColor) ${pattern})`;
}
