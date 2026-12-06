export const railDepth = 0.105;
export const cushionDepth = .033;
export const pocketColor = '#101814';
export const pocketSegments = 64;
export const pocketRimWidth = radius => .04 * radius;

// The only cloth cutouts inside the nose rectangle are the corner
// triangles behind the diagonal mouths.
export function getTableGeometry({ L, W, R, rails, pockets }) {
  const corner = pockets[0].mouth.a.x;
  const clothOutline = [
    { x: corner, y: 0 }, { x: L - corner, y: 0 },
    { x: L, y: corner }, { x: L, y: W - corner },
    { x: L - corner, y: W }, { x: corner, y: W },
    { x: 0, y: W - corner }, { x: 0, y: corner },
  ];
  const cushionSpans = rails.flatMap(({ axis, edge, outward, spans }) =>
    spans.map(([lo, hi]) => ({ axis, edge, outward, lo, hi })));
  // Each circular opening uses the cushion-tip segment as its diameter.
  const pocketCircles = pockets.map(({ name, mouth }) => ({
    name, ...mouth.midpoint, radius: mouth.width / 2,
  }));
  const padding = Math.max(railDepth, ...pocketCircles.map(({ x, y, radius }) =>
    Math.max(-x, x - L, -y, y - W) + (radius + pocketRimWidth(R)) / Math.cos(Math.PI / pocketSegments)));
  return { clothOutline, cushionSpans, pocketCircles, padding };
}
export function pocketOutline({ x, y, mouth: { a, b, outward } }) {
  const tangent = { x: (b.x - a.x) / 2, y: (b.y - a.y) / 2 };
  const back = { x: x + 0.065 * outward.x, y: y + 0.065 * outward.y };
  return [
    a, b,
    { x: back.x + tangent.x, y: back.y + tangent.y },
    { x: back.x + 0.025 * outward.x, y: back.y + 0.025 * outward.y },
    { x: back.x - tangent.x, y: back.y - tangent.y },
  ];
}
