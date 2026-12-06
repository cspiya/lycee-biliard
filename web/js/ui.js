import { TABLE, createState, isAtRest, shoot, simulate } from './physics.js';
import { t, number, initialLanguage, setLanguage } from './i18n.js';
import { randomLayout } from './layout.js';
import { createTopView } from './view2d.js';
import { normalizeDegrees } from './angle.js';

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
  const { L, W, R, pockets } = TABLE;
  const toRadians = degrees => degrees * Math.PI / 180;
  const toDegrees = radians => radians * 180 / Math.PI;
  const contact = { x: L / 2, y: W - .25 };
  const secondDirection = Math.atan2(W - contact.y, .30);
  const defaultSpeedCap = Number(byId('speed').max);
  const presets = {
    solvable: {
      angle: 45, speed: 1.15,
      balls: [
        { id: 'cue', x: contact.x - .37, y: contact.y - .37 },
        { id: 'b1', x: contact.x, y: contact.y + 2 * R },
        { id: 'b2', x: L - .30 + 2 * R * Math.cos(secondDirection), y: contact.y + 2 * R * Math.sin(secondDirection) }
      ]
    },
    impossible: {
      angle: 0, speed: .75, maxSpeed: .75,
      balls: [
        { id: 'cue', x: .30, y: W / 2 },
        { id: 'b1', x: L / 2, y: W / 2 },
        { id: 'b2', x: L - .30, y: W / 2 }
      ]
    }
  };
  const preset = byId('preset');
  const angleRange = byId('angle');
  const angleNumber = byId('angle-number');
  const speedRange = byId('speed');
  const rateRange = byId('rate');
  const shootButton = byId('shoot');
  const solveButton = byId('solve');
  const cameraButtons = [...document.querySelectorAll('[data-camera]')];
  let home = 'solvable';
  let balls = [];
  let angle = 0;
  let speed = 0;
  let perspective;
  let current;
  let worker;
  let animation;
  let simulation;
  let verdict = { key: 'ready' };
  let solverVerdict;
  let solverEvents = [];
  let time = 0;

  const top = createTopView(byId('table-2d'), { onMove: moveBall, canDrag: () => !animation && !worker });

  for (const button of cameraButtons) {
    button.disabled = true;
    button.addEventListener('click', () => perspective?.preset(button.dataset.camera));
  }
  import('./view3d.js').then(({ createPerspectiveView }) => {
    perspective = createPerspectiveView(byId('table-3d'));
    perspective.draw(current);
    for (const button of cameraButtons) button.disabled = false;
  }).catch(() => {
    const container = byId('table-3d');
    const message = document.createElement('p');
    message.dataset.i18n = 'no3d';
    message.textContent = t('no3d');
    container.replaceChildren(message);
  });

  function updateReadouts() {
    byId('speed-value').textContent = number(speed, 3) + ' m/s';
    byId('rate-value').textContent = number(Number(rateRange.value)) + '×';
    byId('time').textContent = number(time, 3) + ' s';
  }

  function draw(frameBalls, aim = null) {
    current = { balls: frameBalls, aim, angle: toRadians(angle) };
    top.draw(current);
    perspective?.draw(current);
  }

  function aimLine() {
    const cue = balls.find(ball => ball.id === 'cue');
    const dx = Math.cos(toRadians(angle));
    const dy = Math.sin(toRadians(angle));
    const boundaryDistance = (origin, direction, span) => {
      if (Math.abs(direction) < 1e-12) return Infinity;
      const edge = direction > 0 ? span : 0;
      const line = direction > 0 ? edge - R : R;
      const contact = (line - origin) / direction;
      const x = cue.x + contact * dx;
      const y = cue.y + contact * dy;
      const inMouth = pockets.some(pocket => Math.hypot(x - pocket.x, y - pocket.y) < pocket.rc + R);
      return inMouth ? (edge - origin) / direction : contact;
    };
    let distance = Math.min(boundaryDistance(cue.x, dx, L), boundaryDistance(cue.y, dy, W));
    const stoppingDistance = speed ** 2 / (2 * TABLE.mu * TABLE.g);
    distance = Math.min(distance, stoppingDistance);
    for (const pocket of pockets) {
      const x = pocket.x - cue.x;
      const y = pocket.y - cue.y;
      const axial = x * dx + y * dy;
      const discriminant = pocket.rc ** 2 - (x * dy - y * dx) ** 2;
      if (axial > 0 && discriminant >= 0) distance = Math.min(distance, axial - Math.sqrt(discriminant));
    }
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
    draw(balls, aimLine());
    updateReadouts();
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
    x = Math.min(L - R, Math.max(R, x));
    y = Math.min(W - R, Math.max(R, y));
    if (pockets.some(pocket => Math.hypot(x - pocket.x, y - pocket.y) <= pocket.rc)) return;
    if (balls.some(ball => ball.id !== id && Math.hypot(x - ball.x, y - ball.y) < 2 * R)) return;
    setCustomLayout(balls.map(ball => ball.id === id ? { id, x, y } : ball));
  }

  function setCustomLayout(layout) {
    clearRun();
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
    const end = frames.at(-1).t;
    time = Math.min(end, time + (now - animation.last) / 1000 * Number(rateRange.value));
    animation.last = now;
    while (animation.index + 1 < frames.length && frames[animation.index + 1].t <= time) animation.index++;
    const a = frames[animation.index];
    const b = frames[animation.index + 1];
    const fraction = b ? (time - a.t) / (b.t - a.t) : 0;
    draw(a.balls.map(ball => {
      const next = b?.balls.find(item => item.id === ball.id);
      if (!next || ball.potted || ball.out || next.potted || next.out) return ball;
      const vx = (next.x - ball.x) / (b.t - a.t);
      const vy = (next.y - ball.y) / (b.t - a.t);
      return { ...ball, x: ball.x + (next.x - ball.x) * fraction, y: ball.y + (next.y - ball.y) * fraction, vx, vy };
    }));
    updateReadouts();
    if (time < end) animation.id = requestAnimationFrame(play);
    else {
      animation = null;
      finishShot();
      time = 0;
      preview();
    }
  }

  function runShot() {
    clearRun();
    const initial = shoot(createState(balls), toRadians(angle), speed);
    try {
      simulation = simulate(initial, { recordEvery: .01 });
      verdict = { key: 'running' };
      showVerdict();
      renderEvents();
      animation = { last: performance.now(), index: 0, id: requestAnimationFrame(play) };
    } catch {
      verdict = { key: 'error' };
      showVerdict();
    }
  }

  function runSolver() {
    clearRun();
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
        const degrees = normalizeDegrees(toDegrees(result.best.angle));
        applySettings(degrees, result.best.speed);
        solverEvents = result.best.events;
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
      request.postMessage({ state: createState(balls), maxSpeed: Number(speedRange.max) });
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

  preset.addEventListener('change', () => {
    if (preset.value !== 'custom') load(preset.value);
  });
  byId('random-layout').addEventListener('click', () => setCustomLayout(randomLayout(Math.random)));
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
  function showLanguage(language) {
    setLanguage(language);
    byId('home-link').href = '../?lang=' + language;
    updateReadouts();
    showVerdict();
    renderEvents();
  }
  for (const button of document.querySelectorAll('[data-language]')) {
    button.addEventListener('click', () => showLanguage(button.dataset.language));
  }
  const views = document.querySelector('.views');
  const viewButtons = [...document.querySelectorAll('[data-view]')];
  for (const button of viewButtons) {
    button.addEventListener('click', () => {
      views.dataset.active = button.dataset.view;
      for (const choice of viewButtons) choice.setAttribute('aria-pressed', String(choice === button));
    });
  }
  showLanguage(initialLanguage());
  load(home);
}
