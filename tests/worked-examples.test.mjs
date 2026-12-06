import assert from 'node:assert/strict';
import test from 'node:test';
import { isValidLayout } from '../web/js/layout.js';
import { isLegalSuccess } from '../web/js/montecarlo.js';
import { createState, shoot, shotTimeLimit, simulate } from '../web/js/physics.js';
import { TABLE } from '../web/js/tables.js';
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
