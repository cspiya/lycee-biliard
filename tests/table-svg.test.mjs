import assert from 'node:assert/strict';
import test from 'node:test';
import { drawTableSvg, svgUnitsPerMetre } from '../web/js/table-svg.js';
import { tables } from '../web/js/tables.js';

test('table SVG draws each full shared pocket circle above the cloth and cushions', t => {
  const previousDocument = globalThis.document;
  globalThis.document = {
    createElementNS(namespace, name) {
      assert.equal(namespace, 'http://www.w3.org/2000/svg');
      const attributes = {};
      return { name, attributes, setAttribute(key, value) { attributes[key] = String(value); } };
    },
  };
  t.after(() => { globalThis.document = previousDocument; });

  for (const table of Object.values(tables)) {
    const children = [];
    drawTableSvg({ append: (...elements) => children.push(...elements) }, table);
    const circles = children.slice(-table.pockets.length);
    assert.equal(children.filter(({ name }) => name === 'circle').length, table.pockets.length);
    assert.deepEqual(circles.map(({ name, attributes }) => ({
      name, x: Number(attributes.cx), y: Number(attributes.cy), radius: Number(attributes.r),
    })), table.pockets.map(({ x, y, rc }) => ({
      name: 'circle',
      x: x * svgUnitsPerMetre,
      y: (table.W - y) * svgUnitsPerMetre,
      radius: rc * svgUnitsPerMetre,
    })));
  }
});
