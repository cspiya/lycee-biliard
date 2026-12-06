import { TABLE } from './physics.js';

const { L, W, rails, pockets } = TABLE;
const corner = pockets[0].mouth.a.x;
export const railDepth = 0.105;

// The only cloth cutouts inside the nose rectangle are the corner
// triangles behind the diagonal mouths.
export const clothOutline = [
  { x: corner, y: 0 }, { x: L - corner, y: 0 },
  { x: L, y: corner }, { x: L, y: W - corner },
  { x: L - corner, y: W }, { x: corner, y: W },
  { x: 0, y: W - corner }, { x: 0, y: corner },
];

export const cushionSpans = rails.flatMap(({ axis, edge, outward, spans }) =>
  spans.map(([lo, hi]) => ({ axis, edge, outward, lo, hi })));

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
