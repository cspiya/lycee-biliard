import { TABLE } from '../web/js/tables.js';
import { createPerspectiveView } from '../web/js/view3d.js';

export function renderHero(visual, canvas, context, balls) {
  const view = createPerspectiveView(visual.querySelector('.hero-render'), TABLE,
    { canvas, context, interactive: false });
  view.draw({ balls });
  visual.dataset.live = '';
  canvas.addEventListener('webglcontextlost', () => {
    view.dispose();
    delete visual.dataset.live;
  }, { once: true });
}
