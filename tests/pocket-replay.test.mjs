import assert from 'node:assert/strict';
import test from 'node:test';
import { createState, shoot, simulate } from '../web/js/physics.js';
import { TABLE, tables } from '../web/js/tables.js';
import { pocketDropDuration, pocketDropPosition, pocketRestingSlots } from '../web/js/pocket-replay.js';

test('resting slots fill each pocket from the back with room for three balls', () => {
  for (const { R, pockets } of Object.values(tables)) {
    for (const { mouth } of pockets) {
      const slots = pocketRestingSlots(mouth, R);
      assert.equal(slots.length, 3);
      let previous = Infinity;
      for (const slot of slots) {
        const dx = slot.x - mouth.midpoint.x;
        const dy = slot.y - mouth.midpoint.y;
        const depth = dx * mouth.outward.x + dy * mouth.outward.y;
        assert.ok(Math.abs(dx * mouth.outward.y - dy * mouth.outward.x) < 1e-12);
        assert.ok(depth > R);
        assert.ok(previous - depth > 2 * R);
        previous = depth;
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

  const { R, pockets } = TABLE;
  const { mouth } = pockets.find(pocket => pocket.name === pots[0].pocket);
  const slots = pocketRestingSlots(mouth, R);
  const floor = -.09;
  const starts = pots.map(pot => final.balls.find(ball => ball.id === pot.ids[0]));
  const first = pocketDropPosition(starts[0], slots, 0, 1, R, floor);
  for (let i = 0; i <= 100; i++) {
    const next = pocketDropPosition(starts[1], slots, 1, i / 100, R, floor);
    assert.ok(Math.hypot(next.x - first.x, next.y - first.y, next.height - first.height) > 2 * R);
  }
  const second = pocketDropPosition(starts[1], slots, 1, 1, R, floor);
  assert.ok(Math.hypot(second.x - slots[1].x, second.y - slots[1].y) < 1e-12);
  assert.equal(second.height, R + floor);
});
