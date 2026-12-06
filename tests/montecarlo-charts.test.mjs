import assert from 'node:assert/strict';
import test from 'node:test';
import { convergenceScale, directionBin, speedBin } from '../web/js/montecarlo-charts.js';
import { wilsonInterval } from '../web/js/montecarlo.js';

const checkpoint = (shots, successes) => ({ shots, bounds: wilsonInterval(successes, shots) });

test('convergence uses later Wilson upper bounds with headroom and readable ticks', () => {
  const result = convergenceScale([
    checkpoint(1, 0), checkpoint(200, 0), checkpoint(800, 4),
    checkpoint(1000, 1), checkpoint(10000, 40), checkpoint(100000, 435),
  ]);
  assert.ok(result.maximum < .012);
  assert.ok(result.maximum > checkpoint(10000, 40).bounds[1] * 1.1);
  assert.equal(result.ticks[0], 0);
  assert.equal(result.ticks.at(-1), result.maximum);
  assert.ok(result.ticks.every((value, index) => index === 0 || value > result.ticks[index - 1]));
});

test('convergence uses the final checkpoint for short runs and clamps at 100%', () => {
  assert.equal(convergenceScale([checkpoint(1, 1)]).maximum, 1);
  assert.deepEqual(convergenceScale([checkpoint(1, 1), checkpoint(50, 0)]).ticks,
    [0, .02, .04, .06, .08]);
});

test('direction and speed bins handle exact boundaries and fixed speeds', () => {
  assert.deepEqual([0, 9.999, 10, 359.999, 360, -1].map(directionBin), [0, 0, 1, 35, 0, 35]);
  assert.deepEqual([0, .499, .5, 5.999, 6].map(speed => speedBin(speed, 6)), [0, 0, 1, 11, 11]);
  assert.equal(speedBin(2.7, 2.7), 5);
  assert.equal(speedBin(.5, .5), 0);
});
