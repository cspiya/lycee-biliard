import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acceptanceRange } from '../web/js/acceptance.js';
import { shotPresets } from '../web/js/layout.js';
import { createState, firstBoundaryDistance, shoot, simulate } from '../web/js/physics.js';
import { solve } from '../web/js/solver.js';
import { getTableGeometry, pocketOutline } from '../web/js/table-geometry.js';
import { tables } from '../web/js/tables.js';

const inch = .0254;
const pool = [2.25 * inch, .170, 4.5625 * inch, 5.0625 * inch, .635 * 2.25 * inch];
const specs = {
  'pool-7': [78 * inch, 39 * inch, ...pool],
  'pool-8': [88 * inch, 44 * inch, ...pool],
  'pool-9': [100 * inch, 50 * inch, ...pool],
  'snooker-12': [3.569, 1.778, .0525, .142, .086, .105, .037],
};
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

for (const [id, table] of Object.entries(tables)) {
  const { L, W, R, m, noseHeight, cornerMouth, sideMouth, pockets, rails } = table;
  test(`${id} geometry follows the selected equipment`, () => {
    [L, W, 2 * R, m, cornerMouth, sideMouth, noseHeight]
      .forEach((value, index) => near(value, specs[id][index]));
    const { clothOutline, cushionSpans } = getTableGeometry(table);
    assert.equal(pockets.length, 6);
    assert.equal(cushionSpans.length, 6);
    for (const { edge, line, outward } of rails) near(line, edge - outward * R);
    near(firstBoundaryDistance({ x: L / 2, y: W / 2 }, { x: 1, y: 0 }, table), L / 2 - R);
    for (const pocket of pockets) {
      const { a, b, midpoint, outward, width } = pocket.mouth;
      near(width, outward.x === 0 ? sideMouth : cornerMouth);
      near(Math.hypot(a.x - b.x, a.y - b.y), width);
      for (const tip of [a, b]) {
        assert.ok(cushionSpans.some(({ axis, edge, lo, hi }) => {
          const along = axis === 'x' ? tip.y : tip.x;
          return tip[axis] === edge && Math.min(Math.abs(along - lo), Math.abs(along - hi)) < 1e-9;
        }));
      }
      const signed = ({ x, y }) => (x - midpoint.x) * outward.x + (y - midpoint.y) * outward.y;
      assert.ok(clothOutline.every(point => signed(point) <= 1e-9));
      assert.ok(pocketOutline(pocket).every(point => signed(point) >= -1e-9));
    }
  });

  test(`${id} scaled preset and solver both pot two balls`, () => {
    const preset = shotPresets(table).solvable;
    // The browser sends the state through a worker via structured cloning.
    const state = structuredClone(createState(preset.balls, table));
    assert.ok(acceptanceRange(state, 'b1', 'top-middle').direct);
    const result = solve(state, { angleStep: Math.PI / 45, maxSpeed: 2 });
    assert.equal(result.success, true);
    for (const [angle, speed] of [[preset.angle * Math.PI / 180, preset.speed],
      [result.best.angle, result.best.speed]]) {
      const { final } = simulate(shoot(state, angle, speed), { recordEvery: 0 });
      assert.equal(final.balls[0].out, false);
      assert.deepEqual(final.balls.map(ball => ball.potted), [false, true, true]);
    }
  });
}
