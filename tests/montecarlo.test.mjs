import assert from 'node:assert/strict';
import test from 'node:test';
import { isLegalSuccess, sampleShots, wilsonInterval } from '../web/js/montecarlo.js';
import { shotPresets } from '../web/js/layout.js';
import { createState, shoot, simulate } from '../web/js/physics.js';
import { TABLE } from '../web/js/tables.js';

test('seed makes the trial stream reproducible and shots stay within their sampling ranges', () => {
  const { balls } = shotPresets().solvable;
  const options = { count: 100, seed: 37, minSpeed: 3, maxSpeed: 6 };
  const sample = [...sampleShots(balls, TABLE, options)];
  assert.equal(sample.length, options.count);
  assert.deepEqual(sample, [...sampleShots(balls, TABLE, options)]);
  assert.notDeepEqual(sample, [...sampleShots(balls, TABLE, { ...options, seed: 38 })]);
  assert.ok(sample.every(({ direction, speed, success }) =>
    direction >= 0 && direction < 360 && speed >= 3 && speed < 6 && typeof success === 'boolean'));
});

test('Wilson interval matches reference values and handles extreme counts', () => {
  const rounded = (successes, count) => wilsonInterval(successes, count).map(value => Number(value.toFixed(6)));
  assert.deepEqual(rounded(50, 100), [.403832, .596168]);
  assert.deepEqual(rounded(0, 100), [0, .036993]);
  assert.deepEqual(rounded(100, 100), [.963007, 1]);
});

test('a successful trial requires two pots, a legal first contact and a safe cue ball', () => {
  const { balls, angle, speed } = shotPresets().solvable;
  const result = simulate(shoot(createState(balls), angle * Math.PI / 180, speed));
  assert.equal(isLegalSuccess(result), true);
  const cue = result.final.balls.find(ball => ball.id === 'cue');
  cue.potted = true;
  assert.equal(isLegalSuccess(result), false);
  cue.potted = false;
  const first = result.events.find(event => event.type === 'ball');
  first.ids = ['b1', 'b2'];
  assert.equal(isLegalSuccess(result), false);
});
