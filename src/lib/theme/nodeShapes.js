// clip-path values keyed by Theme.nodeShape (backend enum: circle/square/
// triangle/heart/diamond/star/pentagon/hexagon). Percentage-based, so the
// same value works unchanged on both the base-size .dot and its larger
// ::before border layer (day-node.module.scss / vertical-timeline.module.
// scss) — clip-path percentages recompute relative to whichever box
// they're applied to.
export const NODE_SHAPE_CLIP_PATH = {
  circle: "circle(50% at 50% 50%)",
  square: "inset(0)",
  triangle: "polygon(50% 0%, 0% 100%, 100% 100%)",
  heart:
    "polygon(50% 15%, 61% 3%, 76% 3%, 89% 13%, 95% 28%, 92% 44%, 82% 58%, 50% 87%, 18% 58%, 8% 44%, 5% 28%, 11% 13%, 24% 3%, 39% 3%)",
  diamond: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
  star: "polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)",
  pentagon: "polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)",
  hexagon: "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)",
};

export function nodeClipPath(shape) {
  return NODE_SHAPE_CLIP_PATH[shape] || NODE_SHAPE_CLIP_PATH.circle;
}
