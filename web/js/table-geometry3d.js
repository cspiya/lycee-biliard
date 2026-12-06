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
  const { L, W, R, noseHeight, rails, pockets } = table;
  const { clothOutline, pocketCircles } = getTableGeometry(table);
  const base = [
    { x: -railDepth, y: -railDepth }, { x: L + railDepth, y: -railDepth },
    { x: L + railDepth, y: W + railDepth }, { x: -railDepth, y: W + railDepth },
  ];
  const solids = [
    { outline: base, bottom: floor - .077, top: floor - .002, material: 'wood' },
  ];
  const wells = new Map();
  const cuts = [];
  for (const pocket of pocketCircles) {
    const { name, radius } = pocket;
    const outerRadius = radius + pocketRimWidth(R);
    const outer = circle(pocket, outerRadius);
    const inner = circle(pocket, radius);
    cuts.push({ outline: outer, x: pocket.x, y: pocket.y,
      reach: outerRadius / Math.cos(Math.PI / pocketSegments) });
    solids.push(
      { outline: outer, bottom: floor - .012, top: floor, material: 'pocket' },
      ...pocketBackWall(pocket, R).map(outline => ({
        outline, bottom: floor, top: noseHeight, material: 'liner', pocket: name,
      })),
    );
    wells.set(name, { x: pocket.x, y: pocket.y, floor, inner });
  }

  function cutPockets(footprint) {
    const xs = footprint.map(point => point.x);
    const ys = footprint.map(point => point.y);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const bottom = Math.min(...ys);
    const top = Math.max(...ys);
    let pieces = [footprint];
    for (const { outline, x, y, reach } of cuts) {
      if (x + reach <= left || x - reach >= right || y + reach <= bottom || y - reach >= top) continue;
      pieces = pieces.flatMap(piece => subtractCut(piece, outline));
    }
    return pieces;
  }

  // Cut the bed and cloth to the outside of the liner.
  for (const outline of cutPockets(clothOutline)) {
    solids.push(
      { outline, bottom: floor, top: -.012, material: 'wood' },
      { outline, bottom: -.012, top: 0, material: 'cloth' },
    );
  }

  function addRail(footprint, material = 'wood', bottom = floor - .002, top = railTop) {
    for (const outline of cutPockets(footprint)) solids.push({ outline, bottom, top, material });
  }

  for (const { axis, edge, outward, spans } of rails) {
    const limit = axis === 'x' ? W : L;
    // The long rails cover the corners; the short rails meet their inner edges.
    const extension = axis === 'x' ? cushionDepth : railDepth;
    addRail(railFootprint(axis, edge, outward, -extension, limit + extension, cushionDepth, railDepth));

    // Between cushion spans the wood wraps around the outside of each liner.
    let end = 0;
    for (const [lo, hi] of spans) {
      addRail(railFootprint(axis, edge, outward, end, lo, 0, cushionDepth));
      addRail(railFootprint(axis, edge, outward, lo, hi, 0, cushionDepth), 'rubber', -.045, noseHeight);
      end = hi;
    }
    addRail(railFootprint(axis, edge, outward, end, limit, 0, cushionDepth));
  }

  for (const { mouth: { a, b, outward } } of pockets) {
    if (outward.x === 0) continue;
    const x = outward.x < 0 ? 0 : L;
    const y = outward.y < 0 ? 0 : W;
    const direction = Math.sign(outward.x);
    const outerY = y + Math.sign(outward.y) * cushionDepth;
    addRail(railFootprint('x', x, direction, Math.min(y, outerY), Math.max(y, outerY), 0, cushionDepth));
    addRail([a, b, { x, y }]);
  }
  return { solids, wells };
}
