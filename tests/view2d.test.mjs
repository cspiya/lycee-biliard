import assert from 'node:assert/strict';
import test from 'node:test';
import { railDepth } from '../web/js/table-geometry.js';
import { tables } from '../web/js/tables.js';
import { createTopView } from '../web/js/view2d.js';

test('top view projects balls and circular pockets uniformly at fractional CSS sizes and DPRs', t => {
  const arcs = [];
  let backingScale;
  let tableScale;
  let width;
  let height;
  let dpr;
  const ctx = new Proxy({
    setTransform(a, b, c, d) { backingScale = [a, d]; },
    scale(x, y) { tableScale = [x, y]; },
    arc(x, y, radius) { arcs.push({ x, y, radius }); },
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
    const expectedRatio = (table.L + 2 * railDepth) / (table.W + 2 * railDepth);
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
      assert.deepEqual(arcs.slice(0, 6), table.pockets.map(({ x, y, rc }) => ({ x, y, radius: rc })));
      assert.ok(arcs.some(({ x, y, radius }) => x === ball.x && y === ball.y && radius === table.R));
    }
  }
});
