import { number, t } from './i18n.js';
import { sampleShots, wilsonInterval } from './montecarlo.js';
import { svgElement } from './table-svg.js';

export function setupProbability(getLayout) {
  const form = document.querySelector('#probability-form');
  const progress = document.querySelector('#probability-progress');
  const status = document.querySelector('#probability-status');
  const plots = document.querySelector('#probability-plots');
  const directions = document.querySelector('#probability-directions');
  const convergence = document.querySelector('#probability-convergence');
  let run;

  function drawPlot(svg, points, maximum, limit, ticks, histogram = false) {
    const color = 'currentColor';
    const x = value => 48 + value / limit * 448;
    const y = value => 138 - value / (maximum || 1) * 118;
    svg.replaceChildren(svgElement('path', { d: 'M48 20V138H496', fill: 'none', stroke: color }));
    const label = (atX, atY, value, anchor = 'middle') => {
      const text = svgElement('text', { x: atX, y: atY, 'text-anchor': anchor, fill: color, 'font-size': 13 });
      text.textContent = value;
      svg.append(text);
    };
    for (const [value, text] of ticks) label(x(value), 158, text);
    label(42, 143, '0', 'end');
    if (maximum) label(42, 25, histogram ? number(maximum, 0) : number(100 * maximum, 2) + '%', 'end');
    if (histogram) {
      const width = (x(limit) - x(0)) / points.length;
      points.forEach((value, index) => svg.append(svgElement('rect', {
        x: x(index * limit / points.length), y: y(value), width: width - 1,
        height: y(0) - y(value), fill: 'var(--probability-ink)',
      })));
    } else {
      svg.append(svgElement('polyline', {
        points: points.map((value, index) => `${x(index + 1)},${y(value)}`).join(' '),
        fill: 'none', stroke: 'var(--probability-ink)', 'stroke-width': 2,
      }));
    }
  }

  function render() {
    progress.hidden = !run || run.done || Boolean(run.error);
    plots.hidden = !run?.done || Boolean(run.error);
    status.textContent = '';
    if (!run) return;
    if (run.error) {
      status.textContent = t(run.error);
      return;
    }
    const { count, seed, frequencies, successes, bins, done } = run;
    const n = frequencies.length;
    progress.max = count;
    progress.value = n;
    const seedLabel = `${t('probabilitySeed')} ${seed}`;
    if (!done) {
      status.textContent = `${number(n, 0)} / ${number(count, 0)} · ${seedLabel}`;
      return;
    }
    const percent = value => number(value * 100, 3) + '%';
    const interval = wilsonInterval(successes, n).map(percent).join(', ');
    status.textContent = `N = ${number(n, 0)} · ${t('probabilitySuccesses')} = ${number(successes, 0)} · ${t('probabilityFrequency')} = ${percent(successes / n)} · ${t('probabilityCI')} [${interval}] · ${seedLabel}`;
    drawPlot(directions, bins, Math.max(...bins), 360,
      [0, 90, 180, 270, 360].map(degrees => [degrees, degrees + '°']), true);
    drawPlot(convergence, frequencies, Math.max(...frequencies), n,
      [0, n / 2, n].map(shots => [shots, number(shots, 0)]));
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const read = name => form.elements.namedItem(name).valueAsNumber;
    const options = { count: read('count'), seed: read('seed'), minSpeed: read('minSpeed'), maxSpeed: read('maxSpeed') };
    if (options.maxSpeed < options.minSpeed || options.maxSpeed <= 0) {
      run = { error: 'probabilityRangeError' };
      render();
      return;
    }
    const { balls, table } = getLayout();
    const trials = sampleShots(balls, table, options);
    const current = run = { ...options, frequencies: [], successes: 0, bins: Array(36).fill(0) };
    function batch() {
      if (run !== current) return;
      const deadline = performance.now() + 8;
      try {
        do {
          const { value, done } = trials.next();
          if (done) {
            current.done = true;
            break;
          }
          if (value.success) {
            current.successes++;
            current.bins[Math.floor(value.direction / 10)]++;
          }
          current.frequencies.push(current.successes / (current.frequencies.length + 1));
        } while (performance.now() < deadline);
      } catch (error) {
        console.error(error);
        current.error = 'probabilitySimulationError';
      }
      render();
      if (!current.done && !current.error) setTimeout(batch, 0);
    }
    render();
    setTimeout(batch, 0);
  });

  return { render, reset() { run = undefined; render(); } };
}
