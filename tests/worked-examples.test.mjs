import assert from 'node:assert/strict';
import test from 'node:test';
import { isValidLayout, shotPresets } from '../web/js/layout.js';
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
  test(`${name}: no solution found at the normal 6 m/s cap`, () => {
    const { balls, maxSpeed } = shotPresets(table).impossible;
    assert.equal(maxSpeed, undefined);
    assert.ok(isValidLayout(balls, table));
    assert.ok(balls.every(ball => ball.y === table.R));
    for (const ball of balls.slice(1)) {
      assert.ok(Math.abs(Math.abs(ball.x - balls[0].x) - 2 * table.R) < 1e-12);
    }
    const result = solve(createState(balls, table), { maxSpeed: 6 });
    assert.equal(result.success, false);
    assert.equal(result.reason, 'not_found');
    assert.ok(result.stats.evaluated > 0);
    assert.deepEqual(result.families, []);
  });

  test(`${name}: zero legal double pots in 20,000 seeded shots from 0.5 to 6 m/s`, () => {
    const { balls } = shotPresets(table).impossible;
    const options = { count: 20_000, seed: 37, minSpeed: 0.5, maxSpeed: 6 };
    let count = 0;
    let successes = 0;
    for (const trial of sampleShots(balls, table, options)) {
      count++;
      successes += Number(trial.success);
    }
    assert.equal(count, options.count);
    assert.equal(successes, 0);
  });
}
