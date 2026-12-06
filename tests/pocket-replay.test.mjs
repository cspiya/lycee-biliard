import assert from 'node:assert/strict';
import test from 'node:test';
import { createState, shoot, simulate } from '../web/js/physics.js';
import { getTableGeometry } from '../web/js/table-geometry.js';
import { getTableGeometry3D } from '../web/js/table-geometry3d.js';
import { TABLE, tables } from '../web/js/tables.js';
import { pocketDropDuration, pocketDropPosition, pocketRestingSlots } from '../web/js/pocket-replay.js';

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

test('resting slots fill each pocket from the back with room for three balls', () => {
  for (const table of Object.values(tables)) {
    const { R, pockets } = table;
    const { solids, wells } = getTableGeometry3D(table);
    for (const { mouth, name } of pockets) {
      const { slots, floor } = wells.get(name);
      assert.deepEqual(slots, pocketRestingSlots(mouth, R));
      assert.equal(slots.length, 3);
      let previous = Infinity;
      for (const [arrival, slot] of slots.entries()) {
        const dx = slot.x - mouth.midpoint.x;
        const dy = slot.y - mouth.midpoint.y;
        const depth = dx * mouth.outward.x + dy * mouth.outward.y;
        assert.ok(Math.abs(dx * mouth.outward.y - dy * mouth.outward.x) < 1e-12);
        assert.ok(depth > R);
        assert.ok(previous - depth > 2 * R);
        previous = depth;
        assertClear({ ...slot, height: floor + R }, R, solids);
        assert.ok(solids.some(({ outline, top, material }) =>
          material === 'pocket' && top === floor && contains(slot, outline)));
        for (const [a, b] of [[mouth.a, mouth.b], [mouth.b, mouth.a]]) {
          const fraction = R / mouth.width;
          const start = { x: a.x + (b.x - a.x) * fraction, y: a.y + (b.y - a.y) * fraction };
          for (let i = 0; i <= 40; i++) {
            assertClear(pocketDropPosition(start, slots, arrival, i / 40, R, floor), R, solids);
          }
        }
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

test('the R28 replay pots two balls into one pocket along paths clear of the occupied slots', () => {
  const initial = createState([
    { id: 'cue', x: 1.69510724, y: .28946695 },
    { id: 'b1', x: .41642726, y: .70574020 },
    { id: 'b2', x: 1.29496111, y: .48893817 },
  ]);
  const { events, final } = simulate(shoot(initial, 152.03518754 * Math.PI / 180, 2.875));
  const pots = events.filter(event => event.type === 'pocket');
  assert.equal(pots.length, 2);
  assert.deepEqual(pots.map(pot => pot.pocket), ['top-middle', 'top-middle']);
  assert.deepEqual(pots.map(pot => pot.ids[0]).sort(), ['b1', 'b2']);
  assert.ok(pots[1].t - pots[0].t > pocketDropDuration);

  const { R } = TABLE;
  const { solids, wells } = getTableGeometry3D(TABLE);
  const { slots, floor } = wells.get(pots[0].pocket);
  const starts = pots.map(pot => final.balls.find(ball => ball.id === pot.ids[0]));
  const first = pocketDropPosition(starts[0], slots, 0, 1, R, floor);
  for (const [arrival, start] of starts.entries()) {
    for (let i = 0; i <= 1000; i++) {
      const next = pocketDropPosition(start, slots, arrival, i / 1000, R, floor);
      assertClear(next, R, solids);
      if (arrival === 1) {
        assert.ok(Math.hypot(next.x - first.x, next.y - first.y, next.height - first.height) > 2 * R);
      }
    }
    const rest = pocketDropPosition(start, slots, arrival, 1, R, floor);
    assert.ok(Math.hypot(rest.x - slots[arrival].x, rest.y - slots[arrival].y) < 1e-12);
    assert.equal(rest.height, R + floor);
  }
});
