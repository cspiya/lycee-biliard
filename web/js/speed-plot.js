import { number, t } from './i18n.js';
import { svgElement } from './table-svg.js';
import { ballColors } from './view2d.js';

export function drawSpeedPlot(svg, legend, frames, end) {
  const left = 62;
  const bottom = 105;
  const width = 438;
  const height = 76;
  const max = frames.reduce((peak, { balls }) =>
    Math.max(peak, ...balls.map(ball => Math.hypot(ball.vx, ball.vy))), 0);
  const ceiling = Math.max(.1, Math.ceil(max * 10) / 10);
  const plotEnd = end || .01;
  const x = time => left + width * time / plotEnd;
  const y = speed => bottom - height * speed / ceiling;
  const line = (x1, y1, x2, y2, stroke) => svgElement('line', { x1, y1, x2, y2, stroke });
  const text = (x, y, value, anchor = 'start') => {
    const element = svgElement('text', { x, y, 'text-anchor': anchor });
    element.textContent = value;
    return element;
  };
  svg.replaceChildren(
    line(left, y(ceiling), x(plotEnd), y(ceiling), '#3a4a42'),
    line(left, y(ceiling), left, bottom, '#b9c8bf'),
    line(left, bottom, x(plotEnd), bottom, '#b9c8bf'),
    text(left - 6, 18, '|v| (m/s)', 'middle'), text(left - 6, y(ceiling) + 4, number(ceiling), 'end'),
    text(left - 6, bottom + 4, '0', 'end'), text(left, 123, '0', 'middle'),
    text(x(plotEnd), 123, number(plotEnd, 2) + ' s', 'end'),
  );
  const items = [];
  for (const [i, { id }] of frames[0].balls.entries()) {
    const points = frames.map(({ t, balls }) => {
      const { vx, vy } = balls[i];
      return x(t).toFixed(2) + ',' + y(Math.hypot(vx, vy)).toFixed(2);
    });
    if (plotEnd > frames.at(-1).t) {
      const { vx, vy } = frames.at(-1).balls[i];
      points.push(x(plotEnd) + ',' + y(Math.hypot(vx, vy)));
    }
    const dash = [null, '5 3', '2 3'][i];
    const style = { points: points.join(' '), stroke: ballColors[id], fill: 'none', 'stroke-width': 2 };
    if (dash) style['stroke-dasharray'] = dash;
    svg.append(svgElement('polyline', style));
    const label = document.createElement('span');
    label.style.color = ballColors[id];
    label.textContent = ['━', '┅', '┈'][i] + ' ' + t(id);
    items.push(label);
  }
  legend.replaceChildren(...items);
  const cursor = line(left, y(ceiling), left, bottom, '#8de6ff');
  svg.append(cursor);
  return time => {
    cursor.setAttribute('x1', x(time));
    cursor.setAttribute('x2', x(time));
  };
}
