import { cushionDepth, getTableGeometry, pocketColor, railDepth } from './table-geometry.js';

export const svgUnitsPerMetre = 1000;

export function svgElement(name, attributes) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

export function drawTableSvg(group, table) {
  const { L, W } = table;
  const { clothOutline, cushionSpans, pocketCircles, padding } = getTableGeometry(table);
  const mm = svgUnitsPerMetre;
  // When drawing directly into an SVG, include the wells in its current frame.
  const viewBox = group.viewBox?.baseVal;
  if (viewBox) {
    const x = Math.min(viewBox.x, -padding * mm);
    const y = Math.min(viewBox.y, -padding * mm);
    const right = Math.max(viewBox.x + viewBox.width, (L + padding) * mm);
    const bottom = Math.max(viewBox.y + viewBox.height, (W + padding) * mm);
    group.setAttribute('viewBox', [x, y, right - x, bottom - y].join(' '));
  }
  const rect = (x, y, width, height, style) => svgElement('rect', {
    x: x * mm, y: (W - y - height) * mm, width: width * mm, height: height * mm, ...style,
  });
  group.append(
    rect(-railDepth, -railDepth, L + 2 * railDepth, W + 2 * railDepth, { rx: 48, fill: '#624631' }),
    svgElement('polygon', {
      points: clothOutline.map(({ x, y }) => `${x * mm},${(W - y) * mm}`).join(' '),
      class: 'table-cloth', fill: '#21855f',
    }),
  );
  for (const { axis, edge, outward, lo, hi } of cushionSpans) {
    const start = edge + Math.min(0, outward * cushionDepth);
    const style = { class: 'cushion', fill: '#164f3b' };
    group.append(axis === 'x'
      ? rect(start, lo, cushionDepth, hi - lo, style)
      : rect(lo, start, hi - lo, cushionDepth, style));
  }
  for (const { x, y, radius } of pocketCircles) {
    group.append(svgElement('circle', {
      cx: x * mm, cy: (W - y) * mm, r: radius * mm, class: 'pocket', fill: pocketColor,
    }));
  }
}
