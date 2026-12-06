import assert from 'node:assert/strict';
import test from 'node:test';
import { createState, shoot, simulate } from '../web/js/physics.js';
import { getTableGeometry, pocketRimWidth, railDepth } from '../web/js/table-geometry.js';
import { getTableGeometry3D } from '../web/js/table-geometry3d.js';
import { tables } from '../web/js/tables.js';
import { pocketDropPosition, schedulePocketDrops, visiblePocketDrop } from '../web/js/pocket-replay.js';

function contains(point, polygon) {
  return polygon.every((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    return (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x) >= 0;
  }) || polygon.every((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    return (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x) <= 0;
  });
}

function distanceToEdges(point, polygon) {
  return Math.min(...polygon.map((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy);
  }));
}

function assertClear(ball, radius, solids) {
  for (const { outline, hole, bottom, top, material } of solids) {
    const horizontal = !contains(ball, outline) ? distanceToEdges(ball, outline)
      : hole && contains(ball, hole) ? distanceToEdges(ball, hole) : 0;
    const vertical = Math.max(0, bottom - ball.height, ball.height - top);
    assert.ok(Math.hypot(horizontal, vertical) >= radius - 1e-10,
      `ball at ${JSON.stringify(ball)} intersects ${material}`);
  }
}

test('the three-dimensional drop fits the true-size opening for both extreme entries', () => {
  for (const table of Object.values(tables)) {
    const { R, pockets } = table;
    const { solids, wells } = getTableGeometry3D(table);
    for (const { mouth, name } of pockets) {
      const well = wells.get(name);
      for (const [a, b] of [[mouth.a, mouth.b], [mouth.b, mouth.a]]) {
        const fraction = R / mouth.width;
        const start = { x: a.x + (b.x - a.x) * fraction, y: a.y + (b.y - a.y) * fraction };
        for (let i = 0; i <= 200; i++) {
          const point = pocketDropPosition(start, well, i / 200, R);
          assertClear(point, R, solids);
        }
        assert.equal(pocketDropPosition(start, well, 1, R).height, well.floor + R);
      }
    }
  }
});

test('raised wood covers the full exterior of every table frame', () => {
  const tolerance = 1e-10;
  for (const table of Object.values(tables)) {
    const { L, W } = table;
    const { solids } = getTableGeometry3D(table);
    const wood = solids.filter(({ material, bottom, top }) => material === 'wood' && bottom < 0 && top > 0);
    for (const [axis, edge, along, limit] of [
      ['x', -railDepth, 'y', W], ['x', L + railDepth, 'y', W],
      ['y', -railDepth, 'x', L], ['y', W + railDepth, 'x', L],
    ]) {
      const spans = wood.map(({ outline }) => outline
        .filter(point => Math.abs(point[axis] - edge) < tolerance).map(point => point[along]))
        .filter(points => points.length >= 2)
        .map(points => [Math.min(...points), Math.max(...points)]).sort(([a], [b]) => a - b);
      let covered = -railDepth;
      for (const [start, end] of spans) {
        assert.ok(start <= covered + tolerance, `${table.label} has a gap on ${axis} = ${edge}`);
        covered = Math.max(covered, end);
      }
      assert.ok(covered >= limit + railDepth - tolerance, `${table.label} has an uncovered corner`);
    }

    for (const { x, y, radius, outward, name } of getTableGeometry(table).pocketCircles) {
      const distance = radius + pocketRimWidth(table.R) + .0002;
      const behindLiner = { x: x + distance * outward.x, y: y + distance * outward.y };
      assert.ok(wood.some(({ outline }) => contains(behindLiner, outline)), name);
    }
  }
});

test('every pocket perimeter is vertically visible down to the well floor', () => {
  const tolerance = 1e-10;
  for (const table of Object.values(tables)) {
    const { pocketCircles } = getTableGeometry(table);
    const { solids, wells } = getTableGeometry3D(table);
    for (const circle of pocketCircles) {
      const { mouth } = table.pockets.find(({ name }) => name === circle.name);
      assert.equal(2 * circle.radius, mouth.width);
      assert.deepEqual({ x: circle.x, y: circle.y }, mouth.midpoint);
      const { floor, inner } = wells.get(circle.name);
      assert.ok(contains(circle, inner));
      assert.ok(Math.abs(distanceToEdges(circle, inner) - circle.radius) < tolerance);
      for (const { outline, hole, top, material } of solids) {
        if (top <= floor) continue;
        // A convex footprint cannot intersect the disk when its nearest
        // edge is beyond the radius, or the entire disk fits inside its hole.
        const clear = hole && contains(circle, hole) && distanceToEdges(circle, hole) >= circle.radius - tolerance
          || !contains(circle, outline) && distanceToEdges(circle, outline) >= circle.radius - tolerance;
        assert.ok(clear, `${table.label} ${circle.name} is obscured by ${material}`);
      }
    }
  }
});

test('the two pots in the R28 same-pocket replay reach the floor without overlapping', () => {
  const initial = createState([
    { id: 'cue', x: 1.69510724, y: .28946695 },
    { id: 'b1', x: .41642726, y: .70574020 },
    { id: 'b2', x: 1.29496111, y: .48893817 },
  ]);
  const result = simulate(shoot(initial, 152.03518754 * Math.PI / 180, 2.875));
  const { R } = initial.table;
  const { solids, wells } = getTableGeometry3D(initial.table);
  const { drops } = schedulePocketDrops(result);
  assert.deepEqual([...drops.keys()].sort(), ['b1', 'b2']);
  const [first, second] = drops.values();
  assert.equal(first.pocket, 'top-middle');
  assert.equal(second.pocket, first.pocket);

  const well = wells.get(first.pocket);
  for (const [drop, other] of [[first, second], [second, first]]) {
    const landing = drop.t + drop.duration;
    for (let i = 0; i <= 200; i++) {
      const time = i === 200 ? landing : drop.t + drop.duration * i / 200;
      assertClear(visiblePocketDrop(drop, well, time, R), R, solids);
      assert.equal(visiblePocketDrop(other, well, time, R), undefined);
    }
    assert.ok(Math.abs(visiblePocketDrop(drop, well, landing, R).height - well.floor - R) < 1e-12);
    assert.deepEqual(visiblePocketDrop(drop, well, (landing + drop.removeAt) / 2, R),
      visiblePocketDrop(drop, well, landing, R));
    assert.equal(visiblePocketDrop(drop, well, drop.removeAt, R), undefined);
  }
});

test('every pocket has a raised liner confined to the outer half of its mouth', () => {
  for (const table of Object.values(tables)) {
    const { solids } = getTableGeometry3D(table);
    for (const { name, mouth: { midpoint, outward, width } } of table.pockets) {
      const signed = ({ x, y }) => (x - midpoint.x) * outward.x + (y - midpoint.y) * outward.y;
      const liner = solids.filter(solid => solid.pocket === name && solid.top > 0);
      assert.ok(liner.length > 0, name);
      assert.ok(liner.every(({ outline, bottom }) => bottom < 0 && outline.every(point => signed(point) >= -1e-12)));
      const back = { x: midpoint.x + (width / 2 + .0005) * outward.x,
        y: midpoint.y + (width / 2 + .0005) * outward.y };
      assert.ok(liner.some(({ outline }) => contains(back, outline)), name);
    }
  }
});

test('a straight shot at 6 m/s is captured by every pocket on every table', () => {
  for (const table of Object.values(tables)) {
    for (const { name, mouth: { midpoint, outward } } of table.pockets) {
      const initial = createState([{ id: 'cue', x: midpoint.x - .25 * outward.x,
        y: midpoint.y - .25 * outward.y }], table);
      const { events, final } = simulate(shoot(initial, Math.atan2(outward.y, outward.x), 6));
      assert.equal(events.length, 1, name);
      assert.equal(events[0].type, 'pocket', name);
      assert.ok(events[0].data.speed > 5.9, name);
      assert.equal(final.balls[0].pocket, name);
      assert.equal(final.balls[0].potted, true);
      assert.equal(final.balls[0].out, false);
    }
  }
});
