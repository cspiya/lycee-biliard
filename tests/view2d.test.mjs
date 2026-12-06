import assert from 'node:assert/strict';
import test from 'node:test';
import { getTableGeometry } from '../web/js/table-geometry.js';
import { tables } from '../web/js/tables.js';
import { createTopView } from '../web/js/view2d.js';

test('top view projects balls, pockets and the selected family fan', t => {
  const arcs = [];
  const fanRays = [];
  let from;
  let to;
  let backingScale;
  let tableScale;
  let width;
  let height;
  let dpr;
  const ctx = new Proxy({
    setTransform(a, b, c, d) { backingScale = [a, d]; },
    scale(x, y) { tableScale = [x, y]; },
    arc(x, y, radius) { arcs.push({ x, y, radius }); },
    moveTo(x, y) { from = { x, y }; },
    lineTo(x, y) { to = { x, y }; },
    stroke() {
      if (this.strokeStyle === '#82eaff') fanRays.push({ from, to });
    },
    createLinearGradient() { return { addColorStop() {} }; },
  }, { get: (target, key) => target[key] ?? (() => {}) });
  const canvas = {
    style: {},
    getContext: () => ctx,
    getBoundingClientRect: () => ({ width, height }),
    addEventListener() {},
  };
  const oldWindow = globalThis.window;
  const oldObserver = globalThis.ResizeObserver;
  globalThis.window = { get devicePixelRatio() { return dpr; }, matchMedia: () => ({ addEventListener() {} }) };
  globalThis.ResizeObserver = class { observe() {} };
  t.after(() => {
    globalThis.window = oldWindow;
    globalThis.ResizeObserver = oldObserver;
  });

  const view = createTopView(canvas, {});
  for (const table of Object.values(tables)) {
    const { padding, pocketCircles } = getTableGeometry(table);
    const expectedRatio = (table.L + 2 * padding) / (table.W + 2 * padding);
    const ball = { id: 'cue', x: table.L / 2, y: table.W / 2 };
    for ([width, height, dpr] of [[251.375, 158.71875, 1.25], [637.625, 322.171875, 2.75]]) {
      arcs.length = 0;
      view.draw({ table, balls: [ball] });
      const [length, breadth] = canvas.style.aspectRatio.split(' / ').map(Number);
      assert.equal(length / breadth, expectedRatio);
      assert.equal(canvas.width, Math.round(width * dpr));
      assert.equal(canvas.height, Math.round(height * dpr));
      const cssX = backingScale[0] * tableScale[0] * width / canvas.width;
      const cssY = -backingScale[1] * tableScale[1] * height / canvas.height;
      assert.ok(Math.abs(cssX - cssY) < 1e-10);
      assert.deepEqual(arcs.slice(0, 6), pocketCircles.map(({ x, y, radius }) => ({ x, y, radius })));
      assert.ok(arcs.some(({ x, y, radius }) => x === ball.x && y === ball.y && radius === table.R));
    }
  }

  const table = tables['pool-9'];
  const cue = { id: 'cue', x: table.L / 2, y: table.W / 2 };
  const intervals = [{ start: .5, end: .52 }, { start: 2, end: 2.03 }];
  view.draw({ table, balls: [cue], familyFan: { from: cue, intervals } });
  assert.equal(fanRays.length, 4);
  for (const [index, { from, to }] of fanRays.entries()) {
    assert.deepEqual(from, { x: cue.x, y: cue.y });
    const expected = intervals[Math.floor(index / 2)][index % 2 ? 'end' : 'start'];
    assert.ok(Math.abs(Math.atan2(to.y - from.y, to.x - from.x) - expected) < 1e-10);
  }
});
