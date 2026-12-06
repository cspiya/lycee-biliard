import { bindLanguage } from '../../assets/lang.js';
import { TABLE, tables } from './tables.js';
import { firstBoundaryDistance, createState, isAtRest, shoot, simulate, shotTimeLimit } from './physics.js';
import { t, number, setLanguage } from './i18n.js';
import { coordinateError, difficultPresetTrials, editCoordinate, isValidLayout, randomLayout, shotPresets } from './layout.js';
import { createTopView } from './view2d.js';
import { schedulePocketDrops } from './pocket-replay.js';
import { workedExamples } from './worked-examples.js';
import { normalizeDegrees } from './angle.js';
import { frameIndex, kinematics, replayAt } from './replay.js';
import { drawSpeedPlot } from './speed-plot.js';
import { minimumLaunchSpeed } from './solver.js';
import { setupProbability } from './probability-ui.js';
import { wilsonInterval } from './montecarlo.js';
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
  const muInput = byId('mu');
  const restitutionInput = byId('restitution');
  const ballRestitutionInput = byId('ball-restitution');
  const timeline = byId('timeline');
  const playButton = byId('play-pause');
  const stepBack = byId('step-back');
  const stepForward = byId('step-forward');
  const editLayoutButton = byId('edit-layout');
  const coordinateInputs = [...document.querySelectorAll('[data-axis]')];
  const velocityArrows = byId('velocity-arrows');
  const accelerationArrows = byId('acceleration-arrows');
  const trailsToggle = byId('trails');
  let replay;
  const tableSelect = byId('table-type');
  for (const [id, definition] of Object.entries(tables)) {
    const option = new Option(definition.label, id);
    option.dataset.i18n = id;
    tableSelect.add(option);
  }
  tableSelect.value = 'pool-9';
  const toRadians = degrees => degrees * Math.PI / 180;
  const toDegrees = radians => radians * 180 / Math.PI;
  let presets = shotPresets(table);
  const exampleMenus = [byId('table-examples'), byId('toolbar-examples')];
  const difficultPresetNote = byId('no-solution-note');
  const angleRange = byId('angle');
  const angleNumber = byId('angle-number');
  const speedRange = byId('speed');
  const speedNumber = byId('speed-number');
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
  const probability = setupProbability(() => ({ balls, table }));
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
  let eventRows = [];
  let activeEventRow;
  const eventScroll = byId('event-scroll');

  const kinematicsRows = new Map(['cue', 'b1', 'b2'].map(id => {
    const row = byId('kinematics').insertRow();
    const label = document.createElement('th');
    label.scope = 'row';
    row.append(label);
    const cells = Array.from({ length: 8 }, () => row.insertCell());
    return [id, { label, cells }];
  }));

  const top = createTopView(byId('table-2d'), { onMove: moveBall, canDrag: () => !replay && !worker });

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

  function updatePresetNote() {
    difficultPresetNote.hidden = home !== 'impossible' || table.mu !== TABLE.mu ||
      table.e !== TABLE.e || table.ballRestitution !== TABLE.ballRestitution ||
      balls.some((ball, index) => ball.x !== presets.impossible.balls[index].x ||
        ball.y !== presets.impossible.balls[index].y);
    if (difficultPresetNote.hidden) return;
    const { successes, rejected } = presets.impossible.verification;
    const { count, seed, minSpeed, maxSpeed } = difficultPresetTrials;
    const completed = count - rejected;
    const percent = value => t('probabilityPercent').replace('{value}', number(value * 100, 3));
    const [low, high] = wilsonInterval(successes, completed).map(percent);
    const values = { successes: number(successes, 0), rejected: number(rejected, 0),
      completed: number(completed, 0), frequency: percent(successes / completed), low, high,
      seed: number(seed, 0), min: number(minSpeed), max: number(maxSpeed) };
    const result = t('presetEstimate').replace(/\{(\w+)\}/g, (_, key) => values[key]);
    difficultPresetNote.textContent = [t('presetSolverFound'),
      result, t('veryHardHelp')].join(' ');
  }

  function updateDimensions() {
    byId('table-dimensions').textContent = number(table.L, 4) + ' × ' + number(table.W, 4) + ' m';
  }

  function updateReadouts() {
    byId('rate-value').textContent = number(Number(rateRange.value)) + '×';
    byId('time').textContent = number(time, 3, true) + ' s';
    byId('mu-value').textContent = number(table.mu, 3, true);
    byId('restitution-value').textContent = number(table.e, 2, true);
    byId('ball-restitution-value').textContent = number(table.ballRestitution, 2, true);
    timeline.setAttribute('aria-valuetext', number(time, 3, true) + ' s');
  }

  function renderKinematics(frameBalls) {
    for (const ball of frameBalls) {
      const { label, cells } = kinematicsRows.get(ball.id);
      label.textContent = t(ball.id);
      const { x, y, vx, vy, speed, ax, ay, acceleration } = ball;
      [x, y, vx, vy, speed, ax, ay, acceleration].forEach((value, index) => {
        cells[index].textContent = number(Math.abs(value) < .0005 ? 0 : value, 3, true);
      });
    }
  }

  function showCoordinateError(input, error) {
    const message = byId(input.dataset.ball + '-coordinate-error');
    const other = coordinateInputs.find(field => field !== input && field.dataset.ball === input.dataset.ball);
    other.removeAttribute('aria-invalid');
    if (error) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    message.dataset.error = error ?? '';
    message.hidden = !error;
    message.textContent = error ? t(error) : '';
  }

  function syncCoordinate(input) {
    const { ball, axis } = input.dataset;
    const coordinate = balls.find(item => item.id === ball)[axis];
    const millimetres = coordinate.toFixed(3);
    const onGrid = Number(millimetres) === coordinate;
    input.step = onGrid ? '0.001' : 'any';
    input.value = onGrid ? millimetres : String(coordinate);
    showCoordinateError(input);
  }

  function syncCoordinates(activeInput) {
    for (const input of coordinateInputs) {
      if (input === activeInput) continue;
      syncCoordinate(input);
    }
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

  function preview() {
    updateAcceptance();
    const cue = balls.find(ball => ball.id === 'cue');
    const bound = minimumLaunchSpeed(cue, balls.filter(ball => ball !== cue), table);
    byId('speed-bound').textContent = number(Math.floor(bound * 1000) / 1000, 3, true) + ' m/s';
    const frameBalls = balls.map(ball => kinematics(ball, table.mu * table.g));
    draw(frameBalls, aimLine());
    renderKinematics(frameBalls);
    updateReadouts();
  }

  function updateAcceptance() {
    if (!overlayEnabled) {
      acceptance = null;
      return;
    }
    const pocket = table.pockets.find(item => item.name === acceptancePocket.value);
    const ball = balls.find(item => item.id === acceptanceBall.value);
    if (acceptance?.table !== table || acceptance?.layout !== balls || acceptance?.pocket !== pocket || acceptance?.ball !== ball) {
      acceptance = { table, layout: balls, pocket, ball, minimum: minimumApproachAngle(pocket.name, table),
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
      button.textContent = t('familySelect');
      button.setAttribute('aria-label', t('familySelect') + ' ' + (index + 1));
      button.setAttribute('aria-pressed', String(selectedFamily === family));
      button.addEventListener('click', () => {
        clearRun();
        verdict = null;
        solverVerdict.key = index === 0 ? 'found' : 'selectedFamily';
        selectFamily(family);
        renderEvents();
        showVerdict();
        preview();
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
    replay = null;
    timeline.value = timeline.max = 0;
    byId('speed-details').hidden = true;
    updateReplayControls();
    time = 0;
    shootButton.disabled = false;
    solveButton.disabled = false;
  }

  function applySettings(nextAngle, nextSpeed) {
    angle = nextAngle;
    speed = nextSpeed;
    angleRange.value = angleNumber.value = angle;
    speedRange.value = speedNumber.value = speed;
  }

  function load(name) {
    clearRun();
    clearFamilies();
    home = name;
    const example = workedExamples.get(name);
    const layout = example ?? presets[name];
    balls = isValidLayout(layout.balls, table)
      ? layout.balls.map(ball => ({ ...ball })) : randomLayout(Math.random, table);
    probability.reset();
    syncCoordinates();
    updatePresetNote();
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
    const clamp = (value, limit) => Math.min(Math.floor((limit - R) * 1000),
      Math.max(Math.ceil(R * 1000), Math.round(value * 1000))) / 1000;
    const point = { id, x: clamp(x, L), y: clamp(y, W) };
    if (coordinateError(point, balls, table)) return;
    setCustomLayout(balls.map(ball => ball.id === id ? point : ball));
  }

  function setCustomLayout(layout, activeInput) {
    if (!isValidLayout(layout, table)) return;
    probability.reset();
    clearRun();
    clearFamilies();
    balls = layout;
    syncCoordinates(activeInput);
    difficultPresetNote.hidden = true;
    solverVerdict = null;
    solverEvents = [];
    renderEvents();
    verdict = { key: 'ready' };
    showVerdict();
    preview();
  }

  function changeShot(nextAngle, nextSpeed, activeInput) {
    clearRun();
    selectFamily(null);
    angle = nextAngle;
    speed = nextSpeed;
    angleRange.value = angle;
    speedRange.value = speed;
    if (activeInput !== speedNumber) speedNumber.value = speed;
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

  function updateReplayControls() {
    editLayoutButton.disabled = !replay;
    timeline.disabled = playButton.disabled = !replay || !replay.end;
    stepBack.disabled = !replay || replay.time <= 0;
    stepForward.disabled = !replay || replay.time >= replay.end;
    const label = t(animation ? 'pause' : 'play');
    playButton.setAttribute('aria-label', label);
    playButton.title = label;
    byId('play-icon').toggleAttribute('hidden', Boolean(animation));
    byId('pause-icon').toggleAttribute('hidden', !animation);
  }

  function renderReplay(playbackTime) {
    const { frames } = simulation;
    time = playbackTime;
    const physicsTime = Math.min(frames.at(-1).t, time);
    replay.time = time;
    timeline.value = playbackTime;
    const sample = replayAt(frames, physicsTime, table.mu * table.g);
    const drops = new Map([...replay.drops].filter(([, drop]) => drop.t <= physicsTime));
    draw(sample.balls, null, { drops, playbackTime, velocityArrows: velocityArrows.checked,
      accelerationArrows: accelerationArrows.checked,
      trails: trailsToggle.checked && { frames, index: sample.index, markers: replay.markers, time } });
    renderKinematics(sample.balls);
    replay.cursor(playbackTime);
    highlightEvent(playbackTime);
    updateReadouts();
    updateReplayControls();
    if (time >= replay.end) {
      if (verdict.key === 'running') finishShot();
    } else if (verdict.key !== 'running') {
      verdict = { key: 'running' };
      showVerdict();
    }
  }

  function pauseReplay() {
    if (animation) cancelAnimationFrame(animation.id);
    animation = null;
    updateReplayControls();
  }

  function play(now) {
    const playbackTime = Math.min(replay.end, replay.time + (now - animation.last) / 1000 * Number(rateRange.value));
    animation.last = now;
    renderReplay(playbackTime);
    if (playbackTime < replay.end) animation.id = requestAnimationFrame(play);
    else pauseReplay();
  }

  function startPlayback() {
    if (!replay.end) return;
    if (replay.time >= replay.end) renderReplay(0);
    animation = { last: performance.now(), id: requestAnimationFrame(play) };
    updateReplayControls();
  }

  function buildPlot() {
    replay.cursor = drawSpeedPlot(byId('speed-plot'), byId('speed-legend'), simulation.frames, replay.end);
  }

  function runShot(eventTime) {
    clearRun();
    const launchAngle = selectedFamily?.representative.angle ?? toRadians(angle);
    const initial = shoot(createState(balls, table), launchAngle, speed);
    try {
      simulation = simulate(initial, { tMax: shotTimeLimit(speed, table), recordEvery: .01, captureTransitions: true });
      verdict = { key: 'running' };
      showVerdict();
      renderEvents();
      const { drops, end } = schedulePocketDrops(simulation);
      const { frames, events } = simulation;
      const markers = events.filter(({ type }) => ['ball', 'cushion', 'pocket'].includes(type))
        .flatMap(({ t, ids, type }) => frames[frameIndex(frames, t)].balls
          .filter(ball => ids.includes(ball.id)).map(({ x, y, id }) => ({ x, y, id, type, t })));
      const steps = [...new Set([...frames.map(frame => frame.t), end])];
      replay = { time: 0, drops, end, markers, steps };
      timeline.max = end;
      byId('speed-details').hidden = false;
      buildPlot();
      renderReplay(eventTime === undefined ? 0 : Math.min(eventTime, end));
      if (eventTime === undefined) startPlayback();
    } catch {
      clearRun();
      preview();
      renderEvents();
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

  function highlightEvent(cursor) {
    const index = simulation?.events[0]?.t <= cursor ? frameIndex(simulation.events, cursor) : -1;
    const row = eventRows[index];
    if (row === activeEventRow) return;
    activeEventRow?.removeAttribute('aria-current');
    activeEventRow = row;
    if (!row) {
      eventScroll.scrollTop = 0;
      return;
    }
    row.setAttribute('aria-current', 'true');
    const bounds = eventScroll.getBoundingClientRect();
    const visible = row.getBoundingClientRect();
    if (visible.top < bounds.top) eventScroll.scrollTop += visible.top - bounds.top;
    else if (visible.bottom > bounds.bottom) eventScroll.scrollTop += visible.bottom - bounds.bottom;
  }

  function renderEvents() {
    const table = byId('event-table');
    const body = byId('events');
    const events = simulation?.events ?? solverEvents;
    table.hidden = !events.length;
    byId('events-empty').hidden = Boolean(events.length);
    eventRows = [];
    activeEventRow = undefined;
    eventScroll.scrollTop = 0;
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
      const jump = document.createElement('button');
      jump.type = 'button';
      jump.textContent = number(event.t, 3) + ' s';
      jump.setAttribute('aria-label', t('jumpToEvent') + ' ' + jump.textContent + ' · ' + t(event.type));
      row.addEventListener('click', () => {
        if (!replay) {
          runShot(event.t);
          return;
        }
        pauseReplay();
        renderReplay(event.t);
      });
      const timeCell = row.insertCell();
      timeCell.append(jump);
      for (const value of [t(event.type), details.join(' · ')]) {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.append(cell);
      }
      eventRows.push(row);
      fragment.append(row);
    }
    body.replaceChildren(fragment);
  }

  for (const input of coordinateInputs) {
    input.addEventListener('input', () => {
      const { ball, axis } = input.dataset;
      const value = input.valueAsNumber;
      const { balls: layout, error } = editCoordinate(balls, ball, axis,
        input.validity.stepMismatch ? NaN : value, table);
      showCoordinateError(input, error);
      if (!error) setCustomLayout(layout, input);
    });
    input.addEventListener('blur', () => syncCoordinate(input));
  }

  function updateParameters() {
    probability.reset();
    table = { ...table, mu: Number(muInput.value), e: Number(restitutionInput.value),
      ballRestitution: Number(ballRestitutionInput.value) };
    clearFamilies();
    updatePresetNote();
    changeShot(angle, speed);
  }
  muInput.addEventListener('input', updateParameters);
  restitutionInput.addEventListener('input', updateParameters);
  ballRestitutionInput.addEventListener('input', updateParameters);
  byId('reset-physics').addEventListener('click', () => {
    muInput.value = TABLE.mu;
    restitutionInput.value = TABLE.e;
    ballRestitutionInput.value = TABLE.ballRestitution;
    updateParameters();
  });

  timeline.addEventListener('input', () => {
    pauseReplay();
    renderReplay(Number(timeline.value));
  });
  playButton.addEventListener('click', () => {
    if (animation) pauseReplay();
    else startPlayback();
  });
  editLayoutButton.addEventListener('click', () => {
    clearRun();
    verdict = { key: 'ready' };
    showVerdict();
    renderEvents();
    preview();
  });
  stepBack.addEventListener('click', () => {
    pauseReplay();
    renderReplay(replay.steps.findLast(t => t < replay.time) ?? 0);
  });
  stepForward.addEventListener('click', () => {
    pauseReplay();
    renderReplay(replay.steps.find(t => t > replay.time) ?? replay.end);
  });
  for (const toggle of [velocityArrows, accelerationArrows, trailsToggle]) {
    toggle.addEventListener('change', () => { if (replay) renderReplay(replay.time); });
  }

  function selectTable(definition, { mu, e, ballRestitution } = table) {
    table = { ...definition, mu, e, ballRestitution };
    presets = shotPresets(table);
    muInput.value = mu;
    restitutionInput.value = e;
    ballRestitutionInput.value = ballRestitution;
    rebuildPerspective();
    updateDimensions();
  }

  function loadExample(name) {
    tableSelect.value = 'pool-9';
    selectTable(TABLE, TABLE);
    load(name);
  }

  for (const menu of exampleMenus) {
    for (const button of menu.querySelectorAll('[data-example]')) {
      button.addEventListener('click', () => {
        const { example } = button.dataset;
        if (workedExamples.has(example)) loadExample(example);
        else {
          if (example === 'solvable' || example === 'impossible') selectTable(tables[tableSelect.value], TABLE);
          load(example);
        }
        menu.open = false;
        menu.querySelector('summary').focus();
      });
    }
    menu.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !menu.open) return;
      menu.open = false;
      menu.querySelector('summary').focus();
    });
  }

  tableSelect.addEventListener('change', () => {
    selectTable(tables[tableSelect.value]);
    load(workedExamples.has(home) ? 'solvable' : home);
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
  speedNumber.addEventListener('input', () => {
    if (speedNumber.validity.valid && Number.isFinite(speedNumber.valueAsNumber)) {
      changeShot(angle, speedNumber.valueAsNumber, speedNumber);
    }
  });
  speedNumber.addEventListener('blur', () => { speedNumber.value = speed; });
  rateRange.addEventListener('input', updateReadouts);
  shootButton.addEventListener('click', () => runShot());
  solveButton.addEventListener('click', runSolver);
  byId('reset').addEventListener('click', () => load(home));
  acceptanceToggle.addEventListener('click', () => {
    overlayEnabled = !overlayEnabled;
    acceptanceToggle.setAttribute('aria-pressed', String(overlayEnabled));
    byId('acceptance-options').hidden = acceptanceResult.hidden = !overlayEnabled;
    if (replay) updateAcceptance();
    else preview();
  });
  for (const select of [acceptanceBall, acceptancePocket]) {
    select.addEventListener('change', () => {
      if (replay) updateAcceptance();
      else preview();
    });
  }
  function showLanguage(language) {
    setLanguage(language);
    updatePresetNote();
    probability.render();
    updateDimensions();
    updateReadouts();
    showVerdict();
    renderEvents();
    renderFamilies();
    if (overlayEnabled && balls.length) updateAcceptance();
    for (const message of document.querySelectorAll('.coordinate-error')) {
      if (message.dataset.error) message.textContent = t(message.dataset.error);
    }
    updateReplayControls();
    if (replay) {
      buildPlot();
      renderReplay(replay.time);
    } else if (balls.length) preview();
  }
  const viewButtons = [...document.querySelectorAll('[data-view]')];
  const narrowScreen = window.matchMedia('(max-width: 650px)');
  let viewChosen = false;
  function showView(view) {
    views.dataset.active = view;
    for (const choice of viewButtons) {
      choice.setAttribute('aria-pressed', String(choice.dataset.view === view));
    }
  }
  function showDefaultView() {
    if (!viewChosen) showView(narrowScreen.matches ? '2d' : 'both');
  }
  showDefaultView();
  narrowScreen.addEventListener('change', showDefaultView);
  for (const button of viewButtons) {
    button.addEventListener('click', () => {
      viewChosen = true;
      showView(button.dataset.view);
    });
  }
  const settingTabs = [...document.querySelectorAll('[data-setting]')];
  function showSettings(tab) {
    for (const choice of settingTabs) {
      const selected = choice === tab;
      choice.setAttribute('aria-selected', String(selected));
      choice.tabIndex = selected ? 0 : -1;
      byId('panel-' + choice.dataset.setting).hidden = !selected;
    }
  }
  for (const [index, tab] of settingTabs.entries()) {
    tab.addEventListener('click', () => showSettings(tab));
    tab.addEventListener('keydown', event => {
      const last = settingTabs.length - 1;
      const next = { ArrowLeft: (index + last) % settingTabs.length,
        ArrowRight: (index + 1) % settingTabs.length, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      showSettings(settingTabs[next]);
      settingTabs[next].focus();
    });
  }
  byId('probability-link').addEventListener('click', () => {
    byId('probability-title').focus({ preventScroll: true });
    byId('probability').scrollIntoView({ block: 'start' });
  });

  bindLanguage(showLanguage);
  const example = new URLSearchParams(location.search).get('example');
  if (workedExamples.has(example)) loadExample(example);
  else load(home);
}
