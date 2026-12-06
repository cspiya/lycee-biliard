import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shotPresets } from '../web/js/layout.js';
import { TABLE, createState, isAtRest, shoot, shotTimeLimit, simulate } from '../web/js/physics.js';
import { solve, traceSampledSlice } from '../web/js/solver.js';

const turn = 2 * Math.PI;
const degree = Math.PI / 180;

function replayOutcome(state, angle, speed) {
  const { events, final } = simulate(shoot(state, angle, speed));
  assert.equal(events.some(event => event.type === 'simultaneous'), false);
  assert.ok(isAtRest(final));
  const cue = final.balls.find(ball => ball.id === 'cue');
  assert.ok(!cue.potted && !cue.out);
  const first = events.find(event => event.type === 'ball');
  assert.ok(first.ids.includes('cue'));
  const pots = events.filter(event => event.type === 'pocket');
  assert.equal(pots.length, 2);
  const cushions = { cue: 0, b1: 0, b2: 0 };
  for (const event of events.slice(0, events.indexOf(pots[1]))) {
    if (event.type === 'cushion') cushions[event.ids[0]]++;
  }
  return {
    firstHit: first.ids.find(id => id !== 'cue'),
    pockets: Object.fromEntries(pots.map(event => [event.ids[0], event.pocket])),
    potOrder: pots.map(event => event.ids[0]),
    cushions,
  };
}

test('the default layout yields distinct ranked families with replayable representatives', () => {
  const state = createState(shotPresets().solvable.balls);
  const { best, families, success } = solve(state);
  assert.equal(success, true);
  assert.ok(families.length >= 2);
  assert.equal(best, families[0].representative);
  const signatures = new Set();
  for (const [index, family] of families.entries()) {
    const { representative: { angle, speed }, angleIntervals, speedInterval, robustness, signature } = family;
    assert.deepEqual(replayOutcome(state, angle, speed), signature);
    assert.ok(!signatures.has(JSON.stringify(signature)));
    signatures.add(JSON.stringify(signature));
    assert.ok(angleIntervals.some(({ start, end }) =>
      (start <= angle && angle <= end) || (start <= angle + turn && angle + turn <= end)));
    assert.ok(speedInterval.min <= speed && speed <= speedInterval.max);
    assert.ok(robustness.angleDegrees >= 0 && robustness.speed >= 0);
    if (index > 0) {
      const previous = families[index - 1].robustness;
      assert.ok(previous.angleDegrees > robustness.angleDegrees ||
        (previous.angleDegrees === robustness.angleDegrees && previous.speed >= robustness.speed));
    }
  }
  for (const { representative: { angle, speed }, robustness, signature } of families.slice(0, 2)) {
    assert.ok(robustness.angleDegrees > 0 && robustness.speed > 0);
    for (const side of [-1, 1]) {
      assert.deepEqual(replayOutcome(state, angle + side * robustness.angleDegrees * degree * .8, speed), signature);
      assert.deepEqual(replayOutcome(state, angle, speed + side * robustness.speed * .8), signature);
    }
  }
});

test('a certified speed-limit failure has no solution families', () => {
  const balls = [
    { id: 'cue', x: .30, y: TABLE.W / 2 },
    { id: 'b1', x: TABLE.L / 2, y: TABLE.W / 2 },
    { id: 'b2', x: TABLE.L - .30, y: TABLE.W / 2 },
  ];
  const maxSpeed = .75;
  const result = solve(createState(balls), { maxSpeed });
  assert.equal(result.reason, 'speed_limit');
  assert.deepEqual(result.families, []);
});

test('the reviewer’s scratch splits the speed slice on the default layout', () => {
  // Historical layout before the presets moved to the millimetre grid.
  const state = createState([
    { id: 'cue', x: .9, y: .65 },
    { id: 'b1', x: 1.27, y: 1.07715 },
    { id: 'b2', x: 2.284475029139687, y: 1.0558900304126924 },
  ]);
  const angle = 52.0027932553 * degree;
  const speed = 5.819140625;
  const signature = replayOutcome(state, angle, speed);
  const scratchSpeed = 5.800;
  const { events } = simulate(shoot(state, angle, scratchSpeed));
  assert.deepEqual(events.filter(event => event.type === 'pocket').map(event => [event.ids[0], event.pocket]), [
    ['b1', 'bottom-right'], ['b2', 'top-left'], ['cue', 'top-right'],
  ]);
  const matches = candidate => {
    const { final } = simulate(shoot(state, angle, candidate));
    const cue = final.balls.find(ball => ball.id === 'cue');
    if (cue.potted || cue.out) return false;
    return JSON.stringify(replayOutcome(state, angle, candidate)) === JSON.stringify(signature);
  };
  const [min, max] = traceSampledSlice(speed, .2, 'speed', matches);
  assert.ok(min > scratchSpeed);
  assert.ok(min < speed && max > speed);
  assert.ok(matches(min) && matches(max));
});

test('the solver includes the direct low-friction family through the review shot speed', () => {
  const table = { ...TABLE, mu: .005, e: 1 };
  const state = createState(shotPresets().solvable.balls, table);
  const maxSpeed = 2.65;
  const options = { maxSpeed, angleStep: degree, speedStep: .65 };
  const directAtCap = ({ families }) => families.some(({ signature, speedInterval }) =>
    signature.firstHit === 'b1' && signature.pockets.b1 === 'top-middle' &&
    signature.pockets.b2 === 'top-right' && Object.values(signature.cushions).every(count => count === 0) &&
    speedInterval.max === maxSpeed);
  assert.equal(directAtCap(solve(state, options)), true);
  assert.equal(directAtCap(solve(state, { ...options, tMax: 20 })), false);

  const shot = shoot(state, 44.960 * degree, maxSpeed);
  const { final } = simulate(shot, { tMax: shotTimeLimit(maxSpeed, table) });
  assert.ok(isAtRest(final));
  assert.ok(Math.abs(final.t - 20.315585) < .000001);
});
