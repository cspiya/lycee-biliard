import { cushionDepth, getTableGeometry, pocketBackWall, pocketRimWidth, pocketSegments, railDepth } from './table-geometry.js';

const floor = -.09;
const railTop = .05;

function circle(center, radius) {
  // Each edge is tangent to the shared circle, leaving its full disk open.
  const vertexRadius = radius / Math.cos(Math.PI / pocketSegments);
  return Array.from({ length: pocketSegments }, (_, index) => {
    const angle = 2 * Math.PI * index / pocketSegments;
    return { x: center.x + vertexRadius * Math.cos(angle), y: center.y + vertexRadius * Math.sin(angle) };
  });
}

function railFootprint(axis, edge, outward, lo, hi, start, end) {
  return [[start, lo], [end, lo], [end, hi], [start, hi]].map(([depth, along]) => {
    const across = edge + outward * depth;
    return axis === 'x' ? { x: across, y: along } : { x: along, y: across };
  });
}

// Partition a convex footprint into pieces outside a convex counterclockwise cut.
function subtractCut(outline, cut) {
  const pieces = [];
  let inside = outline;
  for (const [i, a] of cut.entries()) {
    const b = cut[(i + 1) % cut.length];
    const side = p => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    const distances = inside.map(side);
    if (distances.every(d => d <= 0)) return [outline];
    if (distances.every(d => d >= 0)) continue;

    const outside = [];
    const remainder = [];
    for (const [j, p] of inside.entries()) {
      const d = distances[j];
      if (d <= 0) outside.push(p);
      if (d >= 0) remainder.push(p);
      const k = (j + 1) % inside.length;
      if (d * distances[k] < 0) {
        const q = inside[k];
        const fraction = d / (d - distances[k]);
        const crossing = { x: p.x + fraction * (q.x - p.x), y: p.y + fraction * (q.y - p.y) };
        outside.push(crossing);
        remainder.push(crossing);
      }
    }
    const distinct = polygon => polygon.filter((point, i) => {
      const previous = polygon[(i + polygon.length - 1) % polygon.length];
      return Math.hypot(point.x - previous.x, point.y - previous.y) > 1e-12;
    });
    const piece = distinct(outside);
    if (piece.length >= 3) pieces.push(piece);
    inside = distinct(remainder);
    if (inside.length < 3) return [outline];
  }
  return pieces;
}

export function getTableGeometry3D(table) {
  const { L, W, R, noseHeight } = table;
  const { clothOutline, cushionSpans, pocketCircles } = getTableGeometry(table);
  const base = [
    { x: -railDepth, y: -railDepth }, { x: L + railDepth, y: -railDepth },
    { x: L + railDepth, y: W + railDepth }, { x: -railDepth, y: W + railDepth },
  ];
  const solids = [
    { outline: base, bottom: floor - .077, top: floor - .002, material: 'wood' },
    { outline: clothOutline, bottom: floor, top: -.012, material: 'wood' },
    { outline: clothOutline, bottom: -.012, top: 0, material: 'cloth' },
  ];
  const wells = new Map();
  const cuts = [];
  for (const pocket of pocketCircles) {
    const { name, radius } = pocket;
    const outerRadius = radius + pocketRimWidth(R);
    const outer = circle(pocket, outerRadius);
    const inner = circle(pocket, radius);
    cuts.push({ x: pocket.x, y: pocket.y, radius: outerRadius / Math.cos(Math.PI / pocketSegments), outline: outer });
    solids.push(
      { outline: outer, bottom: floor - .012, top: floor, material: 'pocket' },
      ...pocketBackWall(pocket, R).map(outline => ({
        outline, bottom: floor, top: noseHeight, material: 'liner', pocket: name,
      })),
    );
    wells.set(name, { x: pocket.x, y: pocket.y, floor, inner });
  }

  // Open the same diameter in the cloth, bed and rails.
  for (const material of ['wood', 'cloth']) {
    const index = solids.findIndex(solid => solid.material === material && solid.outline === clothOutline);
    const [bed] = solids.splice(index, 1);
    const outlines = cuts.reduce((pieces, cut) => pieces.flatMap(outline => subtractCut(outline, cut.outline)), [clothOutline]);
    solids.push(...outlines.map(outline => ({ ...bed, outline })));
  }

  for (const { axis, edge, outward, lo, hi } of cushionSpans) {
    for (const [start, end, top, material] of [
      [0, cushionDepth, noseHeight, 'rubber'],
      [cushionDepth, railDepth, railTop, 'wood'],
    ]) {
      const footprint = railFootprint(axis, edge, outward, lo, hi, start, end);
      let outlines = [footprint];
      for (const cut of cuts) {
        const along = axis === 'x' ? cut.y : cut.x;
        const depth = outward * ((axis === 'x' ? cut.x : cut.y) - edge);
        if (along + cut.radius <= lo || along - cut.radius >= hi ||
            depth + cut.radius <= start || depth - cut.radius >= end) continue;
        outlines = outlines.flatMap(outline => subtractCut(outline, cut.outline));
      }
      for (const outline of outlines) solids.push({ outline, bottom: -.045, top, material });
    }
  }
  return { solids, wells };
}
