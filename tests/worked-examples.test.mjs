import assert from 'node:assert/strict';
import test from 'node:test';
import { coordinateError, difficultPresetTrials, isValidLayout, shotPresets } from '../web/js/layout.js';
import { isLegalSuccess, sampleShots } from '../web/js/montecarlo.js';
import { createState, shoot, shotTimeLimit, simulate } from '../web/js/physics.js';
import { TABLE, tables } from '../web/js/tables.js';
import { solve } from '../web/js/solver.js';
import { workedExamples } from '../web/js/worked-examples.js';

const recipes = [
  ['guide', [[.987, .783], [1.270, .443], [2.042, .461]], 315.020, 1.150, 'bottom-right'],
  ['slides', [[.997, .631], [1.270, .450], [1.840, .548]], 335.596, 1.011281365, 'top-right'],
];

for (const [name, coordinates, angle, speed, corner] of recipes) {
  const exact = workedExamples.get(name);
  const grid = { angle, speed, balls: coordinates.map(([x, y], index) =>
    ({ id: exact.balls[index].id, x, y })) };
  for (const [mode, shot] of [['full-precision', exact], ['millimetre-grid', grid]]) {
    test(`the ${name} ${mode} shot pots both objects and stops safely`, () => {
      assert.ok(isValidLayout(shot.balls, TABLE));
      const result = simulate(shoot(createState(shot.balls), shot.angle * Math.PI / 180, shot.speed),
        { tMax: shotTimeLimit(shot.speed, TABLE) });
      assert.ok(isLegalSuccess(result));
      const pots = result.events.filter(event => event.type === 'pocket');
      assert.deepEqual(pots.map(event => [event.ids[0], event.pocket]),
        [['b1', 'bottom-middle'], ['b2', corner]]);
    });
  }
}

for (const [name, table] of Object.entries(tables)) {
  test(`${name}: difficult preset clears balls, cushions and jaws by at least 5 mm`, () => {
    const { balls, speed } = shotPresets(table).impossible;
    assert.equal(speed, 6);
    assert.ok(isValidLayout(balls, table));
    for (const ball of balls) {
      assert.equal(Number(ball.x.toFixed(3)), ball.x);
      assert.equal(Number(ball.y.toFixed(3)), ball.y);
      assert.equal(coordinateError(ball, balls, table, .005), undefined);
      assert.ok(Math.min(ball.x, table.L - ball.x, ball.y, table.W - ball.y) - table.R >= .005);
      for (const { mouth: { a, b } } of table.pockets) {
        for (const jaw of [a, b]) {
          assert.ok(Math.hypot(ball.x - jaw.x, ball.y - jaw.y) - table.R >= .005);
        }
      }
    }
  });

  test(`${name}: dense direct and one-bank search verifies the result through 6 m/s`, () => {
    const { balls } = shotPresets(table).impossible;
    const state = createState(balls, table);
    const result = solve(state, { maxSpeed: 6, angleStep: .05 * Math.PI / 180, speedStep: .05 });
    assert.equal(result.success, true);
    assert.ok(result.stats.evaluated > 0);
    assert.ok(result.stats.simultaneous / result.stats.evaluated < .001);
    assert.equal(result.stats.incomplete, 0);
    const { angle, speed } = result.best;
    assert.ok(isLegalSuccess(simulate(shoot(state, angle, speed),
      { tMax: shotTimeLimit(speed, table), recordEvery: 0 })));
  });

  test(`${name}: reported Monte Carlo result matches the 20,000 seeded shots`, () => {
    const { balls, verification } = shotPresets(table).impossible;
    let completed = 0;
    let rejected = 0;
    let successes = 0;
    for (const trial of sampleShots(balls, table, difficultPresetTrials)) {
      completed += Number(trial.completed);
      rejected += Number(trial.rejected);
      successes += Number(trial.success);
    }
    assert.equal(completed + rejected, difficultPresetTrials.count);
    assert.equal(rejected, verification.rejected);
    assert.equal(successes, verification.successes);
    assert.ok(rejected / difficultPresetTrials.count < .001);
  });
}
