import assert from 'node:assert/strict';
import test from 'node:test';
import { drawTableSvg, svgUnitsPerMetre } from '../web/js/table-svg.js';
import { getTableGeometry } from '../web/js/table-geometry.js';
import { tables } from '../web/js/tables.js';

test('table SVG draws shared openings and outer liners', t => {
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
    let frame;
    const mm = svgUnitsPerMetre;
    drawTableSvg({
      append: (...elements) => children.push(...elements),
      viewBox: { baseVal: { x: -145, y: -145, width: table.L * mm + 290, height: table.W * mm + 290 } },
      setAttribute(key, value) {
        assert.equal(key, 'viewBox');
        frame = value.split(' ').map(Number);
      },
    }, table);
    const circles = children.filter(({ name }) => name === 'circle');
    assert.ok(children.some(({ attributes }) => attributes.class === 'pocket-liner'));
    assert.equal(circles.length, table.pockets.length);
    assert.deepEqual(circles.map(({ name, attributes }) => ({
      name, x: Number(attributes.cx), y: Number(attributes.cy), radius: Number(attributes.r),
    })), getTableGeometry(table).pocketCircles.map(({ x, y, radius }) => ({
      name: 'circle',
      x: x * svgUnitsPerMetre,
      y: (table.W - y) * svgUnitsPerMetre,
      radius: radius * svgUnitsPerMetre,
    })));
    for (const { attributes } of circles) {
      const [x, y, width, height] = frame;
      const [cx, cy, r] = ['cx', 'cy', 'r'].map(key => Number(attributes[key]));
      assert.ok(cx - r >= x && cx + r <= x + width);
      assert.ok(cy - r >= y && cy + r <= y + height);
    }
  }
});
