import assert from 'node:assert/strict';
import test from 'node:test';
import { acceptanceRange, minimumApproachAngle } from '../web/js/acceptance.js';
import { TABLE, createState, simulate } from '../web/js/physics.js';

const ball = (id, x, y) => ({ id, x, y });
const includes = (interval, angle) => interval.start < angle && angle < interval.end;
const side = 'top-middle';

test('straight-in side pocket has a potting range and a reachable ghost arc', () => {
  const state = createState([ball('cue', 1.27, .35), ball('b1', 1.27, .8)]);
  const snapshot = structuredClone(state);
  const range = acceptanceRange(state, 'b1', side);
  assert.equal(range.intervals.length, 1);
  assert.ok(includes(range.intervals[0], Math.PI / 2));
  assert.ok(range.ghostIntervals.some(interval => interval.direct && includes(interval, Math.PI / 2)));
  assert.deepEqual(state, snapshot);
});

test('a flat approach to the side pocket is rejected', () => {
  const state = createState([ball('b1', .3, 1.15)]);
  const range = acceptanceRange(state, 'b1', side);
  assert.equal(range.intervals.length, 0);
  assert.ok(range.rejected.some(interval => interval.reason === 'flat'));
  assert.ok(Math.abs(minimumApproachAngle(side) * 180 / Math.PI - 16.6) < .1);
  const angle = Math.atan2(TABLE.W - 1.15, TABLE.L / 2 - .3);
  state.balls[0].vx = 2 * Math.cos(angle);
  state.balls[0].vy = 2 * Math.sin(angle);
  assert.equal(simulate(state, { recordEvery: 0 }).events[0].type, 'cushion');
});

test('a nearby corner pocket has a wide range', () => {
  const state = createState([ball('b1', .13, .13)]);
  const range = acceptanceRange(state, 'b1', 'bottom-left');
  assert.equal(range.intervals.length, 1);
  const [interval] = range.intervals;
  assert.ok(includes(interval, -3 * Math.PI / 4));
  assert.ok(interval.end - interval.start > 24 * Math.PI / 180);
  assert.equal(minimumApproachAngle('bottom-left'), null);
});

test('ball obstruction limits the range and reported directions agree with simulate', () => {
  const state = createState([
    ball('b1', 1.27, .53), ball('b2', 1.319, 1.17), ball('cue', 1.27, .25)
  ]);
  const range = acceptanceRange(state, 'b1', side);
  assert.ok(range.intervals.length > 0);
  assert.ok(range.rejected.some(interval => interval.reason === 'blocked'));
  assert.ok(range.rejected.some(interval => interval.reason === 'jaw'));
  for (const { start, end, reason } of [...range.intervals, ...range.rejected]) {
    for (const fraction of [.2, .5, .8]) {
      const angle = start + (end - start) * fraction;
      const shot = structuredClone(state);
      shot.balls[0].vx = 2 * Math.cos(angle);
      shot.balls[0].vy = 2 * Math.sin(angle);
      const [first] = simulate(shot, { recordEvery: 0 }).events;
      assert.equal(first.type === 'pocket' && first.pocket === side, !reason);
      if (reason === 'blocked') assert.equal(first.type, 'ball');
    }
  }
});

test('an intervening ball can block the cue path without blocking the pot', () => {
  const state = createState([
    ball('cue', TABLE.L / 2, .2), ball('b2', TABLE.L / 2, .5), ball('b1', TABLE.L / 2, .8)
  ]);
  const range = acceptanceRange(state, 'b1', side);
  assert.ok(includes(range.intervals[0], Math.PI / 2));
  assert.equal(range.direct, false);
});
