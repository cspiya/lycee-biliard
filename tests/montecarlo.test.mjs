import assert from 'node:assert/strict';
import test from 'node:test';
import { Worker } from 'node:worker_threads';
import { startMonteCarlo } from '../web/js/montecarlo-runner.js';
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

test('Monte Carlo counts the low-friction review shot only once the cue comes to rest', () => {
  const { balls } = shotPresets().solvable;
  const table = { ...TABLE, mu: .005, e: 1 };
  // This seed makes the first direction 44.960 degrees to within 1e-7.
  const [trial] = sampleShots(balls, table, { count: 1, seed: 1724876022, minSpeed: 2.65, maxSpeed: 2.65 });
  assert.ok(Math.abs(trial.direction - 44.960) < 1e-7);
  const shot = shoot(createState(balls, table), trial.direction * Math.PI / 180, trial.speed);
  const truncated = simulate(shot);
  assert.equal(truncated.final.t, 20);
  assert.equal(truncated.events.filter(event => event.type === 'pocket').length, 2);
  assert.equal(isLegalSuccess(truncated), false);
  assert.equal(trial.success, true);
});

test('module worker and main-thread fallback produce the same seeded result', { timeout: 5000 }, async () => {
  const { balls } = shotPresets().solvable;
  const options = { count: 100, seed: 37, minSpeed: .5, maxSpeed: 6 };
  const input = { balls, table: TABLE, options };
  const workerModule = new URL('../web/js/montecarlo.worker.js', import.meta.url);
  const bridge = `
    import { parentPort } from 'node:worker_threads';
    globalThis.self = { postMessage: update => parentPort.postMessage(update) };
    await import(${JSON.stringify(workerModule.href)});
    parentPort.on('message', data => self.onmessage({ data }));
  `;
  const worker = new Worker(new URL(`data:text/javascript,${encodeURIComponent(bridge)}`));
  try {
    const workerResult = new Promise((resolve, reject) => {
      worker.on('error', reject);
      worker.on('message', update => {
        if (update.type === 'result') resolve(update);
        if (update.type === 'error') reject(new Error('Worker simulation failed'));
      });
      worker.postMessage(input);
    });
    const fallbackResult = new Promise((resolve, reject) => {
      startMonteCarlo(input, update => {
        if (update.type === 'result') resolve(update);
        if (update.type === 'error') reject(new Error('Fallback simulation failed'));
      });
    });
    const [actual, fallback] = await Promise.all([workerResult, fallbackResult]);
    assert.deepEqual(actual, fallback);
    const trials = [...sampleShots(balls, TABLE, options)];
    const successes = trials.filter(shot => shot.success);
    assert.equal(actual.completed, options.count);
    assert.equal(actual.successes, successes.length);
    for (const [index, sector] of actual.sectors.entries()) {
      const shots = trials.filter(shot => Math.floor(shot.direction / 10) === index);
      const winningSpeeds = shots.filter(shot => shot.success).map(shot => shot.speed);
      assert.equal(sector.shots, shots.length);
      assert.equal(sector.successes, winningSpeeds.length);
      assert.equal(sector.minSpeed, winningSpeeds.length ? Math.min(...winningSpeeds) : null);
      assert.equal(sector.maxSpeed, winningSpeeds.length ? Math.max(...winningSpeeds) : null);
      assert.deepEqual(sector.speedCounts, actual.speeds.map(({ index }) =>
        winningSpeeds.filter(speed => Math.floor(speed * 2) === index).length));
    }
    for (const bin of actual.speeds) {
      const shots = trials.filter(shot => Math.floor(shot.speed * 2) === bin.index);
      assert.equal(bin.shots, shots.length);
      assert.equal(bin.successes, shots.filter(shot => shot.success).length);
    }
    assert.equal(actual.checkpoints.at(-1).successes, successes.length);
    assert.deepEqual(actual.checkpoints.at(-1).bounds, wilsonInterval(successes.length, options.count));
  } finally {
    await worker.terminate();
  }
});
