import { cushionDepth, getTableGeometry, pocketSegments, railDepth } from './table-geometry.js';
import { pocketRestingSlots } from './pocket-replay.js';

const floor = -.09;
const railTop = .05;

function circle(center, radius) {
  return Array.from({ length: pocketSegments }, (_, index) => {
    const angle = 2 * Math.PI * index / pocketSegments;
    return { x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) };
  });
}

function railFootprint(axis, edge, outward, lo, hi, start, end) {
  return [[start, lo], [end, lo], [end, hi], [start, hi]].map(([depth, along]) => {
    const across = edge + outward * depth;
    return axis === 'x' ? { x: across, y: along } : { x: along, y: across };
  });
}

export function getTableGeometry3D(table) {
  const { L, W, R, noseHeight } = table;
  const { clothOutline, cushionSpans } = getTableGeometry(table);
  const base = [
    { x: -railDepth, y: -railDepth }, { x: L + railDepth, y: -railDepth },
    { x: L + railDepth, y: W + railDepth }, { x: -railDepth, y: W + railDepth },
  ];
  const solids = [
    { outline: base, bottom: floor - .077, top: floor - .002, material: 'wood' },
    { outline: clothOutline, bottom: floor, top: -.012, material: 'wood' },
    { outline: clothOutline, bottom: -.012, top: 0, material: 'cloth' },
  ];
  for (const { axis, edge, outward, lo, hi } of cushionSpans) {
    solids.push(
      { outline: railFootprint(axis, edge, outward, lo, hi, 0, cushionDepth),
        bottom: -.045, top: noseHeight, material: 'rubber' },
      { outline: railFootprint(axis, edge, outward, lo, hi, cushionDepth, railDepth),
        bottom: -.045, top: railTop, material: 'wood' },
    );
  }

  const wells = new Map();
  for (const { name, mouth } of table.pockets) {
    const slots = pocketRestingSlots(mouth, R);
    const front = slots.at(-1);
    const back = slots[0];
    const center = { x: (front.x + back.x) / 2, y: (front.y + back.y) / 2 };
    // Fit a ball at each end of the slot row, with clearance from the
    // inscribed polygon walls. Keep the rim behind the mouth at cloth height.
    const innerRadius = Math.hypot(back.x - front.x, back.y - front.y) / 2 + 1.035 * R;
    const outer = circle(center, innerRadius + .04 * R);
    const inner = circle(center, innerRadius);
    solids.push(
      { outline: outer, bottom: floor - .012, top: floor, material: 'pocket' },
      { outline: outer, hole: inner, bottom: floor, top: 0, material: 'rim' },
    );
    wells.set(name, { slots, floor, inner });
  }
  return { solids, wells };
}
