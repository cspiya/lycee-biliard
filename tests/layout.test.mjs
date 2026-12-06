import assert from 'node:assert/strict';
import test from 'node:test';
import { impossiblePresetLabel, setLanguage } from '../web/js/i18n.js';
import { coordinateError, editCoordinate, isValidLayout, randomLayout, shotPresets } from '../web/js/layout.js';
import { TABLE, createState, distanceToMouth, shoot, simulate } from '../web/js/physics.js';
import { tables } from '../web/js/tables.js';

function seededRng(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

test('random layouts clear cushions, pockets and other balls over 1,000 seeds', () => {
  const { L, W, R, pockets } = TABLE;
  for (let seed = 0; seed < 1000; seed++) {
    const balls = randomLayout(seededRng(seed));
    assert.deepEqual(balls.map(ball => ball.id), ['cue', 'b1', 'b2']);
    for (const [index, ball] of balls.entries()) {
      const { x, y } = ball;
      assert.ok(x > R && x < L - R && y > R && y < W - R, `Cushion clearance at seed ${seed}`);
      for (const pocket of pockets) {
        assert.ok(distanceToMouth({ x, y }, pocket.mouth) > R + 0.001, `Pocket clearance at seed ${seed}`);
      }
      for (const other of balls.slice(0, index)) {
        assert.ok(Math.hypot(x - other.x, y - other.y) > 2 * R + .001, `Ball clearance at seed ${seed}`);
      }
    }
  }
});

test('random placement is reproducible from a seed and varies between seeds', () => {
  const layout = randomLayout(seededRng(19));
  assert.deepEqual(layout, randomLayout(seededRng(19)));
  assert.notDeepEqual(layout, randomLayout(seededRng(20)));
});

test('impossible preset labels use each table cap in both languages', t => {
  const { document, location } = globalThis;
  globalThis.document = { documentElement: {}, querySelectorAll: () => [] };
  globalThis.location = { href: 'https://example.test/?lang=fr' };
  t.after(() => { Object.assign(globalThis, { document, location }); });

  const caps = { 'pool-7': '0.662', 'pool-8': '0.704', 'pool-9': '0.75', 'snooker-12': '0.889' };
  for (const [id, table] of Object.entries(tables)) {
    const { maxSpeed } = shotPresets(table).impossible;
    globalThis.location.href = 'https://example.test/?lang=en';
    setLanguage('en');
    assert.equal(impossiblePresetLabel(maxSpeed), `Impossible layout at ${caps[id]} m/s max`);
    globalThis.location.href = 'https://example.test/?lang=fr';
    setLanguage('fr');
    assert.equal(impossiblePresetLabel(maxSpeed), `Placement impossible à ${caps[id].replace('.', ',')} m/s max.`);
  }
});

test('coordinate edits update one axis and preserve the last valid layout on errors', () => {
  for (const table of Object.values(tables)) {
    const layout = shotPresets(table).solvable.balls;
    const [cue, b1] = layout;
    const edited = editCoordinate(layout, 'cue', 'y', .250, table);
    assert.equal(edited.error, undefined);
    assert.deepEqual(edited.balls[0], { ...cue, y: .250 });
    assert.equal(edited.balls[1], b1);
    for (const [value, error] of [[NaN, 'coordinateNumber'], [table.R - .001, 'coordinateBounds']]) {
      assert.deepEqual(editCoordinate(edited.balls, 'cue', 'y', value, table), { balls: edited.balls, error });
    }
    assert.equal(coordinateError({ id: 'cue', x: b1.x, y: b1.y }, layout, table), 'coordinateOverlap');
    assert.equal(coordinateError({ id: 'cue', x: table.R, y: table.R }, layout, table), 'coordinatePocket');
    assert.equal(coordinateError({ id: 'cue', x: table.R, y: table.W / 2 }, layout, table), undefined);
  }
});

test('preset and random coordinates round-trip through the millimetre fields', () => {
  for (const table of Object.values(tables)) {
    const presets = shotPresets(table);
    for (const balls of [presets.solvable.balls, presets.impossible.balls, randomLayout(seededRng(19), table)]) {
      for (const ball of balls) {
        assert.equal(Number(ball.x.toFixed(3)), ball.x);
        assert.equal(Number(ball.y.toFixed(3)), ball.y);
        assert.equal(coordinateError(ball, balls, table), undefined);
      }
    }
    const { angle, speed, balls } = presets.solvable;
    const { final } = simulate(shoot(createState(balls, table), angle * Math.PI / 180, speed));
    assert.deepEqual(final.balls.map(ball => ball.potted), [false, true, true]);
    assert.equal(final.balls[0].out, false);
  }
});

test('every table rejects overlap with the cloth-side cutout even before the capture segment', () => {
  for (const table of Object.values(tables)) {
    for (const { mouth: { midpoint, width, outward } } of table.pockets) {
      const atDepth = distance => ({ id: 'cue',
        x: midpoint.x - distance * outward.x, y: midpoint.y - distance * outward.y });
      const overlap = atDepth(width / 2 + table.R / 2);
      assert.equal(coordinateError(overlap, [], table), 'coordinatePocket');
      assert.equal(isValidLayout([overlap], table), false);
      const clear = atDepth(width / 2 + table.R + .001);
      assert.equal(coordinateError(clear, [], table), undefined);
    }
  }
});
