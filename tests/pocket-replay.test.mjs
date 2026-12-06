import assert from 'node:assert/strict';
import test from 'node:test';
import { createState, shoot, simulate } from '../web/js/physics.js';
import { getTableGeometry } from '../web/js/table-geometry.js';
import { getTableGeometry3D } from '../web/js/table-geometry3d.js';
import { tables } from '../web/js/tables.js';
import { pocketDropDuration, pocketDropPosition } from '../web/js/pocket-replay.js';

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
        for (let i = 0; i <= 40; i++) {
          const point = pocketDropPosition(start, well, i / 40, R);
          if (point.height >= well.floor + R) assertClear(point, R, solids);
        }
        assert.ok(pocketDropPosition(start, well, 1, R).height + R <= well.floor);
      }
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

test('the R28 replay has time to clear the first drop before the second ball arrives', () => {
  const initial = createState([
    { id: 'cue', x: 1.69510724, y: .28946695 },
    { id: 'b1', x: .41642726, y: .70574020 },
    { id: 'b2', x: 1.29496111, y: .48893817 },
  ]);
  const { events } = simulate(shoot(initial, 152.03518754 * Math.PI / 180, 2.875));
  const pots = events.filter(event => event.type === 'pocket');
  assert.equal(pots.length, 2);
  assert.deepEqual(pots.map(pot => pot.pocket), ['top-middle', 'top-middle']);
  assert.deepEqual(pots.map(pot => pot.ids[0]).sort(), ['b1', 'b2']);
  assert.ok(pots[1].t - pots[0].t > pocketDropDuration);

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
