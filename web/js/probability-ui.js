import { number, t } from './i18n.js';
import { startMonteCarlo } from './montecarlo-runner.js';
import { svgElement } from './table-svg.js';

export function setupProbability(getLayout) {
  const form = document.querySelector('#probability-form');
  const progress = document.querySelector('#probability-progress');
  const timing = document.querySelector('#probability-timing');
  const cancel = document.querySelector('#probability-cancel');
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

  function drawConvergence(checkpoints, n) {
    const maximum = checkpoints.reduce((max, { bounds }) => Math.max(max, bounds[1]), 0);
    const x = shots => 78 + shots / n * 418;
    const y = value => 148 - value / maximum * 128;
    const point = (value, shots) => `${x(shots)},${y(value)}`;
    const upper = checkpoints.map(({ bounds, shots }) => point(bounds[1], shots));
    const lower = checkpoints.map(({ bounds, shots }) => point(bounds[0], shots)).reverse();
    convergence.replaceChildren(
      svgElement('path', { d: 'M78 20V148H496', fill: 'none', stroke: 'currentColor' }),
      svgElement('polygon', { points: upper.concat(lower).join(' '), fill: 'var(--probability-ink)', opacity: .24 }),
      svgElement('polyline', { points: checkpoints.map(({ frequency, shots }) => point(frequency, shots)).join(' '),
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

  const format = (key, values) => t(key).replace(/\{(\w+)\}/g, (_, name) => values[name]);
  function duration(seconds) {
    const rounded = Math.round(seconds);
    return format('probabilityDuration', {
      minutes: number(Math.floor(rounded / 60), 0),
      seconds: number(rounded % 60, 0),
    });
  }

  function render() {
    const finished = run?.type === 'result';
    const running = run?.type === 'progress';
    button.disabled = running;
    cancel.hidden = !running;
    progress.hidden = timing.hidden = !running;
    plots.hidden = estimate.hidden = interval.hidden = !finished;
    idle.hidden = Boolean(run);
    status.textContent = '';
    if (!run) return;
    if (run.error) {
      status.textContent = t(run.error);
      return;
    }
    const { count, completed, successes, bins, checkpoints } = run;
    progress.max = count;
    progress.value = completed;
    if (running) {
      const elapsed = (performance.now() - run.started) / 1000;
      timing.textContent = format('probabilityTiming', {
        done: number(completed, 0), total: number(count, 0), elapsed: duration(elapsed),
        remaining: completed ? duration(elapsed * (count - completed) / completed) : t('probabilityEstimating'),
      });
      return;
    }
    const [low, high] = checkpoints.at(-1).bounds.map(percent);
    const values = { count: number(completed, 0), successes: number(successes, 0),
      frequency: percent(successes / completed), low, high };
    estimate.textContent = values.frequency;
    interval.textContent = format('probabilityCI', values);
    status.textContent = format('probabilitySummary', values);
    drawConvergence(checkpoints, completed);
    drawDirections(bins);
  }

  function reset() {
    run?.stop?.();
    run = undefined;
    render();
  }

  cancel.addEventListener('click', () => {
    reset();
    run = { error: 'probabilityCancelled' };
    render();
    button.focus();
  });
  form.addEventListener('input', reset);
  form.addEventListener('change', reset);
  form.addEventListener('submit', event => {
    event.preventDefault();
    reset();
    const read = name => form.elements.namedItem(name).valueAsNumber;
    const options = { count: read('count'), seed: read('seed'), minSpeed: read('minSpeed'), maxSpeed: read('maxSpeed') };
    if (options.maxSpeed < options.minSpeed || options.maxSpeed <= 0) {
      run = { error: 'probabilityRangeError' };
      render();
      return;
    }
    const current = run = { type: 'progress', count: options.count, completed: 0, started: performance.now() };
    current.stop = startMonteCarlo({ ...getLayout(), options }, update => {
      if (run !== current) return;
      Object.assign(current, update);
      if (update.type === 'error') current.error = 'probabilitySimulationError';
      render();
    });
    render();
  });

  return { render, reset };
}
