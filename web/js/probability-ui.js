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

  const estimate = document.querySelector('#probability-estimate');
  const interval = document.querySelector('#probability-ci');
  const idle = document.querySelector('#probability-idle');
  const button = document.querySelector('#probability-run');
  const percent = value => t('probabilityPercent').replace('{value}', number(100 * value, 3));

  function label(svg, x, y, value, anchor = 'middle') {
    const text = svgElement('text', { x, y, 'text-anchor': anchor, fill: 'currentColor', 'font-size': 15 });
    text.textContent = value;
    svg.append(text);
  }

  function drawConvergence(frequencies, bounds) {
    const n = frequencies.length;
    const maximum = bounds.reduce((max, [, high]) => Math.max(max, high), 0);
    const x = shots => 78 + shots / n * 418;
    const y = value => 148 - value / maximum * 128;
    const point = (value, index) => `${x(index + 1)},${y(value)}`;
    const upper = bounds.map(([, high], index) => point(high, index));
    const lower = bounds.map(([low], index) => point(low, index)).reverse();
    convergence.replaceChildren(
      svgElement('path', { d: 'M78 20V148H496', fill: 'none', stroke: 'currentColor' }),
      svgElement('polygon', { points: upper.concat(lower).join(' '), fill: 'var(--probability-ink)', opacity: .24 }),
      svgElement('polyline', { points: frequencies.map(point).join(' '),
        fill: 'none', stroke: 'var(--probability-ink)', 'stroke-width': 2 }),
    );
    for (const shots of [0, Math.floor(n / 2), n]) label(convergence, x(shots), 170, number(shots, 0));
    label(convergence, 70, 153, percent(0), 'end');
    label(convergence, 70, 25, percent(maximum), 'end');
  }

  function drawDirections(bins) {
    const cx = 180;
    const cy = 95;
    const radius = 65;
    const maximum = Math.max(...bins);
    directions.replaceChildren(
      svgElement('circle', { cx, cy, r: radius, fill: 'none', stroke: 'currentColor', opacity: .5 }),
      svgElement('circle', { cx, cy, r: radius / 2, fill: 'none', stroke: 'currentColor', opacity: .25 }),
      svgElement('path', { d: 'M115 95H245 M180 30V160', stroke: 'currentColor', opacity: .25 }),
    );
    bins.forEach((value, index) => {
      if (!value) return;
      const r = radius * value / maximum;
      const at = degrees => {
        const radians = degrees * Math.PI / 180;
        return `${cx + r * Math.cos(radians)} ${cy - r * Math.sin(radians)}`;
      };
      directions.append(svgElement('path', {
        d: `M${cx} ${cy} L${at(index * 10)} A${r} ${r} 0 0 0 ${at((index + 1) * 10)} Z`,
        fill: 'var(--probability-ink)', stroke: 'var(--panel)', 'stroke-width': .6,
      }));
    });
    label(directions, 267, 100, '0°');
    label(directions, 180, 22, '90°');
    label(directions, 91, 100, '180°');
    label(directions, 180, 181, '270°');
    if (maximum) label(directions, 247, 43, number(maximum, 0), 'start');
  }

  function render() {
    const finished = Boolean(run?.done && !run.error);
    const running = Boolean(run && !run.done && !run.error);
    button.disabled = running;
    progress.hidden = !running;
    plots.hidden = estimate.hidden = interval.hidden = !finished;
    idle.hidden = Boolean(run);
    status.textContent = '';
    if (!run) return;
    if (run.error) {
      status.textContent = t(run.error);
      return;
    }
    const { count, frequencies, successes, bins } = run;
    const n = frequencies.length;
    progress.max = count;
    progress.value = n;
    if (!finished) {
      status.textContent = `${number(n, 0)} / ${number(count, 0)}`;
      return;
    }
    const [low, high] = run.bounds.at(-1).map(percent);
    const values = { count: number(n, 0), successes: number(successes, 0),
      frequency: percent(successes / n), low, high };
    const format = key => t(key).replace(/\{(\w+)\}/g, (_, name) => values[name]);
    estimate.textContent = values.frequency;
    interval.textContent = format('probabilityCI');
    status.textContent = format('probabilitySummary');
    drawConvergence(frequencies, run.bounds);
    drawDirections(bins);
  }

  function reset() {
    run = undefined;
    render();
  }

  form.addEventListener('input', reset);
  form.addEventListener('change', reset);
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
    const current = run = { ...options, frequencies: [], bounds: [], successes: 0, bins: Array(36).fill(0) };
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
          const n = current.frequencies.length + 1;
          current.frequencies.push(current.successes / n);
          current.bounds.push(wilsonInterval(current.successes, n));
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

  return { render, reset };
}
