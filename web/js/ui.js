import { bindLanguage } from '../../assets/lang.js';
import { TABLE, tables } from './tables.js';
import { clearsPockets, firstBoundaryDistance, createState, isAtRest, shoot, simulate } from './physics.js';
import { impossiblePresetLabel, t, number, setLanguage } from './i18n.js';
import { randomLayout, shotPresets } from './layout.js';
import { createTopView } from './view2d.js';
import { pocketDropDuration } from './pocket-replay.js';
import { normalizeDegrees } from './angle.js';
import { acceptanceRange, minimumApproachAngle } from './acceptance.js';

if (typeof document === 'undefined') {
  self.addEventListener('message', async ({ data }) => {
    try {
      const { solve } = await import('./solver.js');
      const { state, maxSpeed } = data;
      self.postMessage({ result: solve(state, { maxSpeed }) });
    } catch (error) {
      self.postMessage({ error: error.message });
    }
  });
} else {
  start();
}

function start() {
  const byId = id => document.getElementById(id);
  let table = TABLE;
  const tableSelect = byId('table-type');
  for (const [id, definition] of Object.entries(tables)) tableSelect.add(new Option(definition.label, id));
  tableSelect.value = 'pool-9';
  const toRadians = degrees => degrees * Math.PI / 180;
  const toDegrees = radians => radians * 180 / Math.PI;
  const defaultSpeedCap = Number(byId('speed').max);
  let presets = shotPresets(table);
  const preset = byId('preset');
  const impossibleOption = preset.querySelector('[value="impossible"]');
  const angleRange = byId('angle');
  const angleNumber = byId('angle-number');
  const speedRange = byId('speed');
  const rateRange = byId('rate');
  const shootButton = byId('shoot');
  const solveButton = byId('solve');
  const familyList = byId('family-list');
  const views = document.querySelector('.views');
  const acceptanceToggle = byId('acceptance-toggle');
  const acceptanceBall = byId('acceptance-ball');
  const acceptancePocket = byId('acceptance-pocket');
  const acceptanceResult = byId('acceptance-result');
  let overlayEnabled = false;
  let acceptance;
  for (const { name } of TABLE.pockets) {
    const option = new Option(name, name);
    option.dataset.i18n = name;
    acceptancePocket.add(option);
  }
  acceptancePocket.value = 'top-middle';
  const cameraButtons = [...document.querySelectorAll('[data-camera]')];
  let home = 'solvable';
  let balls = [];
  let angle = 0;
  let speed = 0;
  let perspective;
  let perspectiveModule;
  let current;
  let worker;
  let animation;
  let simulation;
  let verdict = { key: 'ready' };
  let solverVerdict;
  let solverEvents = [];
  let families = [];
  let selectedFamily;
  let time = 0;

  const top = createTopView(byId('table-2d'), { onMove: moveBall, canDrag: () => !animation && !worker });

  for (const button of cameraButtons) {
    button.disabled = true;
    button.addEventListener('click', () => perspective?.preset(button.dataset.camera));
  }
  function rebuildPerspective() {
    if (!perspectiveModule) return;
    perspective?.dispose();
    perspective = perspectiveModule.createPerspectiveView(byId('table-3d'), table);
  }
  import('./view3d.js').then(module => {
    perspectiveModule = module;
    rebuildPerspective();
    perspective.draw(current);
    for (const button of cameraButtons) button.disabled = false;
  }).catch(() => {
    perspectiveModule = null;
    const container = byId('table-3d');
    const message = document.createElement('p');
    message.dataset.i18n = 'no3d';
    message.textContent = t('no3d');
    container.replaceChildren(message);
  });

  function updatePresetLabel() {
    impossibleOption.textContent = impossiblePresetLabel(presets.impossible.maxSpeed);
  }

  function updateDimensions() {
    byId('table-dimensions').textContent = number(table.L, 4) + ' × ' + number(table.W, 4) + ' m';
  }

  function updateReadouts() {
    byId('speed-value').textContent = number(speed, 3) + ' m/s';
    byId('rate-value').textContent = number(Number(rateRange.value)) + '×';
    byId('time').textContent = number(time, 3) + ' s';
  }

  function familyFan() {
    return selectedFamily && {
      from: balls.find(ball => ball.id === 'cue'),
      intervals: selectedFamily.angleIntervals,
    };
  }

  function draw(frameBalls, aim, playback = {}) {
    current = { table, balls: frameBalls, aim, angle: toRadians(angle), acceptance: aim && acceptance, familyFan: familyFan(), ...playback };
    top.draw(current);
    perspective?.draw(current);
  }

  function aimLine() {
    const { R } = table;
    const cue = balls.find(ball => ball.id === 'cue');
    const dx = Math.cos(toRadians(angle));
    const dy = Math.sin(toRadians(angle));
    const stoppingDistance = speed ** 2 / (2 * table.mu * table.g);
    let distance = Math.min(firstBoundaryDistance(cue, { x: dx, y: dy }, table), stoppingDistance);
    let ghost = false;
    for (const object of balls.filter(ball => ball.id !== 'cue')) {
      const x = object.x - cue.x;
      const y = object.y - cue.y;
      const axial = x * dx + y * dy;
      const discriminant = (2 * R) ** 2 - (x * dy - y * dx) ** 2;
      if (axial <= 0 || discriminant < 0) continue;
      const hit = Math.max(0, axial - Math.sqrt(discriminant));
      if (hit <= distance) {
        distance = hit;
        ghost = true;
      }
    }
    return { from: cue, to: { x: cue.x + distance * dx, y: cue.y + distance * dy }, ghost };
  }

  function preview(keepPerspective = false) {
    updateAcceptance();
    if (keepPerspective) {
      top.draw({ table, balls, aim: aimLine(), acceptance, familyFan: familyFan() });
    } else {
      draw(balls, aimLine());
    }
    updateReadouts();
  }

  function updateAcceptance() {
    if (!overlayEnabled) {
      acceptance = null;
      return;
    }
    const pocket = table.pockets.find(item => item.name === acceptancePocket.value);
    const ball = balls.find(item => item.id === acceptanceBall.value);
    if (acceptance?.layout !== balls || acceptance?.pocket !== pocket || acceptance?.ball !== ball) {
      acceptance = { layout: balls, pocket, ball, minimum: minimumApproachAngle(pocket.name, table),
        range: ball && acceptanceRange(createState(balls, table), ball.id, pocket.name) };
    }
    const { minimum, range } = acceptance;
    const degrees = value => number(toDegrees(value), 1) + '°';
    if (!range) {
      acceptanceResult.textContent = t(pocket.name) + ' · ' +
        (minimum === null ? t('selectBallForRange') : t('minimumApproach') + ' ' + degrees(minimum));
      return;
    }
    const intervals = range.intervals.map(({ start, end }) => {
      const first = normalizeDegrees(toDegrees(start));
      const last = first + toDegrees(end - start);
      return number(first, 1) + '° → ' + number(last > 360 ? last - 360 : last, 1) + '°';
    });
    const directions = intervals.length ? t('possibleDirections') + ' ' + intervals.join(', ') : t('noDirections');
    const reasons = [...new Set(range.rejected.map(({ reason }) => t('acceptance_' + reason)))];
    acceptanceResult.textContent = [
      ball.id + ' → ' + t(pocket.name) + ' · ' + directions,
      t('directShot') + ' ' + t(range.direct ? 'yes' : 'no'),
      reasons.length && t('rejections') + ' ' + reasons.join(', '),
      intervals.length && t('ghostLegend')
    ].filter(Boolean).join(' · ');
  }

  function showVerdict() {
    const element = byId('verdict');
    const messages = [solverVerdict, verdict].filter(Boolean);
    element.dataset.success = String(messages.some(message => message.success));
    element.replaceChildren(...messages.map(({ key, evaluated, simultaneous }) => {
      const text = [t(key)];
      if (Number.isFinite(evaluated)) text.push(t('evaluated') + ' · ' + number(evaluated, 0));
      if (simultaneous > 0) text.push(t('skippedSimultaneous') + ' · ' + number(simultaneous, 0));
      const line = document.createElement('span');
      line.textContent = text.join(' ');
      return line;
    }));
  }

  function selectFamily(family) {
    selectedFamily = family;
    for (const [index, button] of [...familyList.querySelectorAll('button')].entries()) {
      button.setAttribute('aria-pressed', String(families[index] === family));
    }
    if (!family) return;
    const { angle, speed, events } = family.representative;
    applySettings(normalizeDegrees(toDegrees(angle)), speed);
    solverEvents = events;
  }

  function renderFamilies() {
    byId('solution-families').hidden = !families.length;
    familyList.replaceChildren(...families.map((family, index) => {
      const { signature, angleIntervals, speedInterval, robustness } = family;
      const { firstHit, pockets, potOrder, cushions } = signature;
      const item = document.createElement('li');
      const details = document.createElement('div');
      const description = document.createElement('strong');
      description.textContent = potOrder.map(id => t(id) + ' → ' + t(pockets[id])).join(', ');
      const contacts = document.createElement('span');
      contacts.textContent = t('familyFirst') + ' ' + t(firstHit) + ' · ' + t('familyCushions') + ' ' +
        Object.entries(cushions).map(([id, count]) => t(id) + ' ' + count).join(', ');
      const ranges = document.createElement('span');
      const angles = angleIntervals.map(({ start, end }) => {
        const first = number(toDegrees(start), 3);
        const last = number(end > 2 * Math.PI ? normalizeDegrees(toDegrees(end)) : toDegrees(end), 3);
        return (first === last ? first : first + '..' + last) + '°';
      });
      ranges.textContent = t('familyBounds') + ' · ' + t('angle') + ' ' + angles.join(', ') + ' · ' + t('speed') + ' ' +
        number(speedInterval.min, 3) + '..' + number(speedInterval.max, 3) + ' m/s';
      const tolerance = document.createElement('span');
      tolerance.textContent = t('familyTolerance') + ' ±' + number(Math.floor(robustness.angleDegrees * 1000) / 1000, 3) +
        '° / ±' + number(Math.floor(robustness.speed * 1000) / 1000, 3) + ' m/s';
      details.append(description, contacts, ranges, tolerance);
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = t('familyPlay');
      button.setAttribute('aria-label', t('familyPlay') + ' ' + (index + 1));
      button.setAttribute('aria-pressed', String(selectedFamily === family));
      button.addEventListener('click', () => {
        selectFamily(family);
        views.querySelector('.view-' + views.dataset.active).scrollIntoView({ block: 'nearest' });
        runShot();
      });
      item.append(details, button);
      return item;
    }));
  }

  function clearFamilies() {
    families = [];
    selectedFamily = null;
    renderFamilies();
  }

  function clearRun() {
    if (animation) cancelAnimationFrame(animation.id);
    animation = null;
    worker?.terminate();
    worker = null;
    simulation = null;
    time = 0;
    shootButton.disabled = false;
    solveButton.disabled = false;
  }

  function applySettings(nextAngle, nextSpeed) {
    angle = nextAngle;
    speed = nextSpeed;
    angleRange.value = angleNumber.value = angle;
    speedRange.value = speed;
  }

  function load(name) {
    clearRun();
    clearFamilies();
    home = name;
    const layout = presets[name];
    preset.value = name;
    preset.querySelector('[value="custom"]').hidden = true;
    balls = layout.balls.map(ball => ({ ...ball }));
    speedRange.max = layout.maxSpeed ?? defaultSpeedCap;
    applySettings(layout.angle, layout.speed);
    solverVerdict = null;
    solverEvents = [];
    renderEvents();
    verdict = { key: 'ready' };
    showVerdict();
    preview();
  }

  function moveBall(id, x, y) {
    const { L, W, R } = table;
    x = Math.min(L - R, Math.max(R, x));
    y = Math.min(W - R, Math.max(R, y));
    if (!clearsPockets({ x, y }, 0, table)) return;
    if (balls.some(ball => ball.id !== id && Math.hypot(x - ball.x, y - ball.y) < 2 * R)) return;
    setCustomLayout(balls.map(ball => ball.id === id ? { id, x, y } : ball));
  }

  function setCustomLayout(layout) {
    clearRun();
    clearFamilies();
    balls = layout;
    preset.querySelector('[value="custom"]').hidden = false;
    preset.value = 'custom';
    speedRange.max = defaultSpeedCap;
    solverVerdict = null;
    solverEvents = [];
    renderEvents();
    verdict = { key: 'ready' };
    showVerdict();
    preview();
  }

  function changeShot(nextAngle, nextSpeed) {
    clearRun();
    selectFamily(null);
    angle = nextAngle;
    speed = nextSpeed;
    angleRange.value = angle;
    speedRange.value = speed;
    solverVerdict = null;
    solverEvents = [];
    renderEvents();
    verdict = { key: 'ready' };
    showVerdict();
    preview();
  }

  function finishShot() {
    const { L, W } = table;
    const { events, final } = simulation;
    const first = events.find(event => event.type === 'ball');
    const cue = final.balls.find(ball => ball.id === 'cue');
    const potted = id => final.balls.some(ball => ball.id === id && ball.potted);
    if (events.at(-1)?.type === 'simultaneous') verdict = { key: 'unsupportedSimultaneous' };
    else if (cue.potted) verdict = { key: 'scratched' };
    else if (cue.out || !(cue.x >= 0 && cue.x <= L && cue.y >= 0 && cue.y <= W)) verdict = { key: 'cueOffTable' };
    else if (!isAtRest(final)) verdict = { key: 'inconclusive' };
    else if (!first?.ids.includes('cue') || !first.ids.some(id => id === 'b1' || id === 'b2')) {
      verdict = { key: 'firstContact' };
    }
    else if (potted('b1') && potted('b2')) verdict = { key: 'won', success: true };
    else verdict = { key: 'missed' };
    showVerdict();
  }

  function play(now) {
    const frames = simulation.frames;
    const physicsEnd = frames.at(-1).t;
    const { end, drops } = animation;
    const playbackTime = Math.min(end, animation.time + (now - animation.last) / 1000 * Number(rateRange.value));
    animation.time = playbackTime;
    time = Math.min(physicsEnd, playbackTime);
    animation.last = now;
    while (animation.index + 1 < frames.length && frames[animation.index + 1].t <= time) animation.index++;
    const a = frames[animation.index];
    const b = frames[animation.index + 1];
    const fraction = b ? (time - a.t) / (b.t - a.t) : 0;
    const activeDrops = new Map([...drops].filter(([, drop]) => drop.t <= time));
    draw(a.balls.map(ball => {
      const drop = activeDrops.get(ball.id);
      if (drop) return { ...ball, potted: true, x: drop.x, y: drop.y };
      const next = b?.balls.find(item => item.id === ball.id);
      if (!next || ball.potted || ball.out || next.potted || next.out) return ball;
      const vx = (next.x - ball.x) / (b.t - a.t);
      const vy = (next.y - ball.y) / (b.t - a.t);
      return { ...ball, x: ball.x + (next.x - ball.x) * fraction, y: ball.y + (next.y - ball.y) * fraction, vx, vy };
    }), null, { drops: activeDrops, playbackTime });
    updateReadouts();
    if (playbackTime < end) animation.id = requestAnimationFrame(play);
    else {
      animation = null;
      finishShot();
      time = 0;
      preview(drops.size > 0);
    }
  }

  function runShot() {
    clearRun();
    const launchAngle = selectedFamily?.representative.angle ?? toRadians(angle);
    const initial = shoot(createState(balls, table), launchAngle, speed);
    try {
      simulation = simulate(initial, { recordEvery: .01 });
      verdict = { key: 'running' };
      showVerdict();
      renderEvents();
      const drops = new Map();
      const previousDrops = new Map();
      let end = simulation.frames.at(-1).t;
      for (const event of simulation.events.filter(item => item.type === 'pocket')) {
        const [id] = event.ids;
        const { x, y } = simulation.final.balls.find(ball => ball.id === id);
        const previous = previousDrops.get(event.pocket);
        // Clear the entrance before the next ball reaches the same mouth.
        if (previous) previous.duration = Math.min(previous.duration, event.t - previous.t);
        const drop = { t: event.t, pocket: event.pocket, arrival: previous ? previous.arrival + 1 : 0,
          duration: pocketDropDuration, x, y };
        drops.set(id, drop);
        previousDrops.set(event.pocket, drop);
        end = Math.max(end, event.t + pocketDropDuration);
      }
      animation = { last: performance.now(), index: 0, time: 0, drops, end, id: requestAnimationFrame(play) };
    } catch {
      verdict = { key: 'error' };
      showVerdict();
    }
  }

  function runSolver() {
    clearRun();
    clearFamilies();
    preview();
    verdict = { key: 'searching' };
    solverVerdict = null;
    solverEvents = [];
    renderEvents();
    showVerdict();
    shootButton.disabled = true;
    solveButton.disabled = true;
    function settle(result) {
      worker?.terminate();
      worker = null;
      verdict = null;
      if (result?.success && result.best) {
        families = result.families;
        selectFamily(families[0]);
        renderFamilies();
        solverVerdict = { key: 'found', evaluated: result.stats?.evaluated, success: true };
      } else if (result) {
        solverVerdict = {
          key: result.reason || 'not_found',
          evaluated: result.stats?.evaluated
        };
      } else {
        solverVerdict = { key: 'error' };
      }
      solverVerdict.simultaneous = result?.stats?.simultaneous;
      shootButton.disabled = false;
      solveButton.disabled = false;
      showVerdict();
      renderEvents();
      preview();
    }
    try {
      const request = new Worker(import.meta.url, { type: 'module' });
      worker = request;
      request.onmessage = ({ data }) => {
        if (worker === request) settle(data.result);
      };
      request.onerror = () => {
        if (worker === request) settle(null);
      };
      request.postMessage({ state: createState(balls, table), maxSpeed: Number(speedRange.max) });
    } catch {
      settle(null);
    }
  }

  function renderEvents() {
    const table = byId('event-table');
    const body = byId('events');
    const events = simulation?.events ?? solverEvents;
    table.hidden = !events.length;
    const fragment = document.createDocumentFragment();
    for (const event of events) {
      const row = document.createElement('tr');
      const details = event.ids.map(t);
      if (event.pocket) details.push(t(event.pocket));
      const { cutAngle, before, after, speed: removalSpeed } = event.data ?? {};
      if (Number.isFinite(cutAngle)) details.push(t('cut') + ' ' + number(toDegrees(cutAngle), 1) + '°');
      for (const [label, velocities] of [['before', before], ['after', after]]) {
        if (!velocities) continue;
        const values = (Array.isArray(velocities) ? velocities : [velocities])
          .map(velocity => velocity?.speed ?? Math.hypot(velocity?.vx, velocity?.vy));
        if (values.every(Number.isFinite)) {
          details.push(t(label) + ' ' + values.map(value => number(value, 3) + ' m/s').join(' / '));
        }
      }
      if (Number.isFinite(removalSpeed)) details.push(number(removalSpeed, 3) + ' m/s');
      for (const value of [number(event.t, 3) + ' s', t(event.type), details.join(' · ')]) {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.append(cell);
      }
      fragment.append(row);
    }
    body.replaceChildren(fragment);
  }

  tableSelect.addEventListener('change', () => {
    table = tables[tableSelect.value];
    presets = shotPresets(table);
    updatePresetLabel();
    rebuildPerspective();
    updateDimensions();
    load(home);
  });
  preset.addEventListener('change', () => {
    if (preset.value !== 'custom') load(preset.value);
  });
  byId('random-layout').addEventListener('click', () => setCustomLayout(randomLayout(Math.random, table)));
  angleRange.addEventListener('input', () => {
    changeShot(Number(angleRange.value), speed);
    angleNumber.value = angle;
  });
  angleNumber.addEventListener('input', () => {
    const degrees = angleNumber.valueAsNumber;
    if (Number.isFinite(degrees)) changeShot(normalizeDegrees(degrees), speed);
  });
  angleNumber.addEventListener('change', () => { angleNumber.value = angle; });
  speedRange.addEventListener('input', () => changeShot(angle, Number(speedRange.value)));
  rateRange.addEventListener('input', updateReadouts);
  shootButton.addEventListener('click', runShot);
  solveButton.addEventListener('click', runSolver);
  byId('reset').addEventListener('click', () => load(home));
  acceptanceToggle.addEventListener('click', () => {
    overlayEnabled = !overlayEnabled;
    acceptanceToggle.setAttribute('aria-pressed', String(overlayEnabled));
    byId('acceptance-options').hidden = acceptanceResult.hidden = !overlayEnabled;
    if (animation) updateAcceptance();
    else preview();
  });
  for (const select of [acceptanceBall, acceptancePocket]) {
    select.addEventListener('change', () => {
      if (animation) updateAcceptance();
      else preview();
    });
  }
  function showLanguage(language) {
    setLanguage(language);
    updatePresetLabel();
    updateDimensions();
    updateReadouts();
    showVerdict();
    renderEvents();
    renderFamilies();
    if (overlayEnabled) updateAcceptance();
  }
  const viewButtons = [...document.querySelectorAll('[data-view]')];
  for (const button of viewButtons) {
    button.addEventListener('click', () => {
      views.dataset.active = button.dataset.view;
      for (const choice of viewButtons) choice.setAttribute('aria-pressed', String(choice === button));
    });
  }
  bindLanguage(showLanguage);
  load(home);
}
