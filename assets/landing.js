import { railDepth } from '../web/js/table-geometry.js';
import { drawTableSvg, svgElement, svgUnitsPerMetre } from '../web/js/table-svg.js';
import { TABLE } from '../web/js/tables.js';
import { ballColors } from '../web/js/view2d.js';
import { applyLanguage, bindLanguage } from './lang.js';

bindLanguage(applyLanguage);

const contact = document.querySelector('#contact');
const email = document.querySelector('#email');
contact.hidden = false;
contact.addEventListener('click', () => {
  const address = ['alinapijaszepesi', ['gmail', 'com'].join('.')].join('@');
  email.textContent = address;
  email.href = 'mailto:' + address;
  email.hidden = false;
  email.focus();
  contact.hidden = true;
});

const demoBalls = [
  { id: 'cue', x: .63, y: .48 },
  { id: 'b1', x: 1.36, y: .57 },
  { id: 'b2', x: 1.78, y: .91 },
];
const visual = document.querySelector('.hero-visual');
const fallback = visual.querySelector('.hero-fallback');
const mm = svgUnitsPerMetre;
const padding = (railDepth + .04) * mm;
fallback.setAttribute('viewBox',
  [-padding, -padding, TABLE.L * mm + 2 * padding, TABLE.W * mm + 2 * padding].join(' '));
drawTableSvg(fallback, TABLE);
for (const { id, x, y } of demoBalls) {
  fallback.append(svgElement('circle', {
    cx: x * mm, cy: (TABLE.W - y) * mm, r: TABLE.R * mm, fill: ballColors[id],
  }));
}

const canvas = document.createElement('canvas');
const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
if (context) {
  import('./table-hero.js')
    .then(({ renderHero }) => renderHero(visual, canvas, context, demoBalls))
    .catch(() => { delete visual.dataset.live; });
}
