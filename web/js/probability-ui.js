import { number, t } from './i18n.js';
import { startMonteCarlo } from './montecarlo-runner.js';
import { wilsonInterval } from './montecarlo.js';
import { convergenceScale, directionBin, speedBinWidth } from './montecarlo-charts.js';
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

  const logX = document.querySelector('#probability-log-x');
  const checkpointControl = document.querySelector('#probability-checkpoint');
  const sectorControl = document.querySelector('#probability-sector');
  const speedChart = document.querySelector('#probability-speeds');

  function label(svg, x, y, value, anchor = 'middle') {
    const text = svgElement('text', { x, y, 'text-anchor': anchor, fill: 'currentColor', 'font-size': 12 });
    text.textContent = value;
    svg.append(text);
  }

  function trackPointer(svg, select) {
    function update(event) {
      const matrix = svg.getScreenCTM();
      if (matrix) select(new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()));
    }
    svg.onpointerdown = event => {
      svg.setPointerCapture(event.pointerId);
      update(event);
    };
    svg.onpointermove = event => {
      if (event.pointerType === 'mouse' || svg.hasPointerCapture(event.pointerId)) update(event);
    };
  }

  function shotDetails(shots, successes, bounds) {
    const [low, high] = bounds?.map(percent) ?? [];
    return format(shots ? 'probabilityPoint' : 'probabilityEmptyBin', {
      count: number(shots, 0), successes: number(successes, 0),
      frequency: shots ? percent(successes / shots) : '', low, high,
    });
  }

  function setDetail(detail, control, text) {
    detail.textContent = text;
    control?.setAttribute('aria-valuetext', text);
  }

  function drawConvergence(checkpoints, n) {
    const { maximum, ticks } = convergenceScale(checkpoints);
    const log = logX.checked && n > 1;
    const x = shots => 60 + (log ? Math.log(shots) / Math.log(Math.max(2, n)) : shots / n) * 270;
    const y = value => 150 - value / maximum * 130;
    const point = (value, shots) => `${x(shots)},${y(value)}`;
    convergence.replaceChildren();
    for (const tick of ticks) {
      convergence.append(svgElement('path', { d: `M60 ${y(tick)}H330`,
        stroke: 'currentColor', opacity: .25 }));
      label(convergence, 55, y(tick) + 4, percent(tick), 'end');
    }
    const marks = log
      ? [1, ...[10, 100, 1000, 10000].filter(value => Math.log(value) / Math.log(n) <= .84), n]
      : [0, Math.floor(n / 2), n];
    for (const shots of new Set(marks)) label(convergence, x(shots), 170, number(shots, 0));

    const upper = checkpoints.map(({ bounds, shots }) => point(bounds[1], shots));
    const lower = checkpoints.map(({ bounds, shots }) => point(bounds[0], shots)).reverse();
    // The nested viewport clips early samples above the displayed scale.
    const plot = svgElement('svg', { x: 60, y: 20, width: 270, height: 130, viewBox: '60 20 270 130',
      overflow: 'hidden' });
    plot.append(
      svgElement('polygon', { points: upper.concat(lower).join(' '), fill: 'var(--probability-ink)', opacity: .45 }),
      svgElement('polyline', { points: checkpoints.map(({ frequency, shots }) => point(frequency, shots)).join(' '),
        fill: 'none', stroke: 'var(--probability-ink)', 'stroke-width': 2 }),
    );
    convergence.append(plot, svgElement('path', { d: 'M60 20V150H330', fill: 'none', stroke: 'currentColor' }));
    const crosshair = svgElement('path', { fill: 'none', stroke: 'currentColor', 'stroke-dasharray': '3 3' });
    convergence.append(crosshair);
    const detail = document.querySelector('#probability-checkpoint-detail');
    function select(index) {
      const { shots, successes, frequency, bounds } = checkpoints[index];
      const ordinate = Math.max(20, y(frequency));
      crosshair.setAttribute('d', `M${x(shots)} 20V150 M60 ${ordinate}H330`);
      run.selectedCheckpoint = index;
      checkpointControl.value = index;
      setDetail(detail, checkpointControl, shotDetails(shots, successes, bounds));
    }
    checkpointControl.max = checkpoints.length - 1;
    checkpointControl.oninput = () => select(checkpointControl.valueAsNumber);
    trackPointer(convergence, ({ x: pointerX }) => {
      let nearest = 0;
      checkpoints.forEach(({ shots }, index) => {
        if (Math.abs(x(shots) - pointerX) < Math.abs(x(checkpoints[nearest].shots) - pointerX)) nearest = index;
      });
      select(nearest);
    });
    logX.onchange = () => drawConvergence(checkpoints, n);
    select(run.selectedCheckpoint ?? checkpoints.length - 1);
  }

  function speedLabel(index) {
    return format('probabilitySpeedRange', {
      low: number(index * speedBinWidth), high: number((index + 1) * speedBinWidth),
    });
  }

  function drawDirections(sectors, speeds) {
    const cx = 180;
    const cy = 95;
    const radius = 65;
    const maximum = Math.max(...sectors.map(sector => sector.successes));
    directions.replaceChildren(
      svgElement('circle', { cx, cy, r: radius, fill: 'none', stroke: 'currentColor', opacity: .5 }),
      svgElement('circle', { cx, cy, r: radius / 2, fill: 'none', stroke: 'currentColor', opacity: .25 }),
      svgElement('path', { d: 'M115 95H245 M180 30V160', stroke: 'currentColor', opacity: .25 }),
    );
    function wedge(index, r, attributes) {
      const at = degrees => {
        const radians = degrees * Math.PI / 180;
        return `${cx + r * Math.cos(radians)} ${cy - r * Math.sin(radians)}`;
      };
      return svgElement('path', {
        d: `M${cx} ${cy} L${at(index * 10)} A${r} ${r} 0 0 0 ${at((index + 1) * 10)} Z`,
        ...attributes,
      });
    }
    sectors.forEach(({ successes }, index) => {
      if (successes) directions.append(wedge(index, radius * successes / maximum,
        { fill: 'var(--probability-ink)', stroke: 'var(--panel)', 'stroke-width': .6 }));
    });
    label(directions, 267, 100, '0°');
    label(directions, 180, 22, '90°');
    label(directions, 91, 100, '180°');
    label(directions, 180, 181, '270°');
    document.querySelector('#probability-direction-scale').textContent =
      format('probabilityRadialMax', { count: number(maximum, 0) });

    const highlight = svgElement('g', {});
    directions.append(highlight);
    const detail = document.querySelector('#probability-sector-detail');
    function select(index) {
      run.selectedSector = index;
      const { shots, successes, minSpeed, maxSpeed, speedCounts } = sectors[index];
      highlight.replaceChildren(wedge(index, radius, {
        fill: 'var(--probability-ink)', 'fill-opacity': .2, stroke: 'currentColor', 'stroke-width': 1.4,
      }));
      sectorControl.value = index;
      const angle = format('probabilityAngleRange', { low: index * 10, high: (index + 1) * 10 });
      const bounds = shots ? wilsonInterval(successes, shots) : undefined;
      const result = `${angle}. ${shotDetails(shots, successes, bounds)}`;
      setDetail(detail, sectorControl, result);
      if (successes) {
        const range = format('probabilitySpeedRange', { low: number(minSpeed, 3), high: number(maxSpeed, 3) });
        const histogram = speeds.map(({ index: bin }, offset) =>
          `${speedLabel(bin)} (${number(speedCounts[offset], 0)})`).join(', ');
        detail.append(document.createElement('br'), format('probabilitySectorSpeeds', { range, histogram }));
      } else {
        detail.append(document.createElement('br'), t('probabilityNoSuccessSpeeds'));
      }
    }
    sectorControl.oninput = () => select(sectorControl.valueAsNumber);
    trackPointer(directions, ({ x, y }) => {
      const distance = Math.hypot(x - cx, y - cy);
      if (distance > 2 && distance <= radius + 8) select(directionBin(Math.atan2(cy - y, x - cx) * 180 / Math.PI));
    });
    select(run.selectedSector ?? sectors.findIndex(sector => sector.successes === maximum));
  }

  function drawSpeeds(speeds) {
    const detail = document.querySelector('#probability-speed-detail');
    const rates = speeds.map(({ shots, successes }) => shots ? successes / shots : 0);
    const maximum = Math.max(...rates);
    document.querySelector('#probability-speed-scale').textContent =
      format('probabilitySpeedScale', { max: percent(maximum) });
    function select(index) {
      run.selectedSpeed = index;
      buttons.forEach((button, offset) => button.setAttribute('aria-pressed', String(index === offset)));
      detail.textContent = buttons[index].getAttribute('aria-label');
    }
    const buttons = speeds.map(({ index, shots, successes }, offset) => {
      const button = document.createElement('button');
      button.type = 'button';
      const bounds = shots ? wilsonInterval(successes, shots) : undefined;
      button.setAttribute('aria-label', `${speedLabel(index)}. ${shotDetails(shots, successes, bounds)}`);
      const track = document.createElement('span');
      track.className = 'probability-speed-track';
      const bar = document.createElement('span');
      bar.style.height = `${maximum ? rates[offset] / maximum * 100 : 0}%`;
      track.append(bar);
      const tick = document.createElement('span');
      tick.textContent = number(index * speedBinWidth);
      button.append(track, tick);
      button.onpointerenter = button.onfocus = button.onclick = () => select(offset);
      return button;
    });
    speedChart.replaceChildren(...buttons);
    select(run.selectedSpeed ?? rates.indexOf(maximum));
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
    const { count, completed, successes, sectors, speeds, checkpoints } = run;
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
    drawDirections(sectors, speeds);
    drawSpeeds(speeds);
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
