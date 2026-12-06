import assert from 'node:assert/strict';
import test from 'node:test';
import { impossiblePresetLabel, setLanguage } from '../web/js/i18n.js';
import { randomLayout, shotPresets } from '../web/js/layout.js';
import { TABLE, distanceToMouth } from '../web/js/physics.js';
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
    assert.equal(impossiblePresetLabel(maxSpeed), `Impossible shot at ${caps[id]} m/s max`);
    globalThis.location.href = 'https://example.test/?lang=fr';
    setLanguage('fr');
    assert.equal(impossiblePresetLabel(maxSpeed), `Coup impossible à ${caps[id].replace('.', ',')} m/s max.`);
  }
});
