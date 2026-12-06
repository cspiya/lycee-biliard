import { TABLE, distanceToMouth, isAtRest, shoot, simulate } from './physics.js';

const TURN = 2 * Math.PI;
const DEG = Math.PI / 180;
const MAX_SPEED = 6;

export function ghostBall(objectBall, pocket, table = TABLE) {
  const target = pocket.mouth?.midpoint ?? pocket;
  const dx = target.x - objectBall.x;
  const dy = target.y - objectBall.y;
  const length = Math.hypot(dx, dy);
  if (!length) return { x: objectBall.x, y: objectBall.y };
  return {
    x: objectBall.x - 2 * table.R * dx / length,
    y: objectBall.y - 2 * table.R * dy / length,
  };
}

export function cutAngle(cueBall, objectBall, pocket, table = TABLE) {
  const ghost = ghostBall(objectBall, pocket, table);
  const ix = ghost.x - cueBall.x;
  const iy = ghost.y - cueBall.y;
  const target = pocket.mouth?.midpoint ?? pocket;
  const ox = target.x - objectBall.x;
  const oy = target.y - objectBall.y;
  return Math.abs(Math.atan2(ix * oy - iy * ox, ix * ox + iy * oy));
}

function aimWindow(cue, target, radius) {
  const dx = target.x - cue.x;
  const dy = target.y - cue.y;
  return { center: Math.atan2(dy, dx), half: Math.asin(Math.min(1, radius / Math.hypot(dx, dy))) };
}

function firstContactAngles(cue, objects, step, table) {
  const { L, W, R, e } = table;
  const banks = [['x', R], ['x', L - R], ['y', R], ['y', W - R]];
  const angles = [];
  for (const ball of objects) {
    const ghosts = table.pockets.map(pocket => ghostBall(ball, pocket, table));
    for (const bank of [null, ...banks]) {
      // Unfold the rebound, stretching the normal offset by 1/e to
      // account for the loss of normal speed at the cushion.
      const unfold = point => {
        if (!bank) return point;
        const [axis, line] = bank;
        return { ...point, [axis]: line + (line - point[axis]) / e };
      };
      const { center, half } = aimWindow(cue, unfold(ball), 2 * R / (bank ? e : 1));
      const divisions = Math.max(1, Math.ceil(2 * half / step));
      angles.push(center);
      for (let i = 0; i <= divisions; i++) angles.push(center - half + 2 * half * i / divisions);
      for (const ghost of ghosts) {
        const target = unfold(ghost);
        angles.push(Math.atan2(target.y - cue.y, target.x - cue.x));
      }
    }
  }
  return angles;
}

function compare(a, b) {
  return a.speed - b.speed || b.margin - a.margin || a.angle - b.angle;
}

export function solve(state, opts = {}) {
  const table = state.table ?? TABLE;
  const maxSpeed = Math.min(MAX_SPEED, opts.maxSpeed ?? MAX_SPEED);
  const angleStep = opts.angleStep ?? 0.5 * DEG;
  const speedStep = opts.speedStep ?? 0.5;
  if (!Number.isFinite(angleStep) || angleStep <= 0 || !Number.isFinite(speedStep) || speedStep <= 0) {
    throw new RangeError('Search steps must be finite and positive');
  }
  const fineAngle = 0.02 * DEG;
  const stats = { evaluated: 0, simultaneous: 0 };
  const candidates = [];
  const failure = reason => ({ success: false, best: null, candidates, reason, stats });
  const cue = state.balls.find(ball => ball.id === 'cue');
  const objects = state.balls.filter(ball => ball.id === 'b1' || ball.id === 'b2');
  if (!cue || objects.length !== 2 || cue.potted || cue.out ||
      objects.some(ball => ball.potted || ball.out)) {
    return failure('not_found');
  }

  const a = table.mu * table.g;
  const minDistance = Math.max(0, Math.min(...objects.map(ball =>
    Math.hypot(ball.x - cue.x, ball.y - cue.y) - 2 * table.R)));
  // Even lossless transfers of the launch energy cannot cover less than this
  // combined distance: the cue must make contact and each object must reach a pocket.
  const minTravel = minDistance + objects.reduce((sum, ball) => sum + Math.max(0,
    Math.min(...table.pockets.map(pocket => distanceToMouth(ball, pocket.mouth)))), 0);
  const minSpeed = Math.sqrt(2 * a * minTravel);
  if (maxSpeed < minSpeed || maxSpeed <= 0) return failure('speed_limit');

  const seen = new Set();
  const promising = new Map();
  function evaluate(angle, speed) {
    angle = ((angle % TURN) + TURN) % TURN;
    if (speed < minSpeed - 1e-9 || speed <= 0 || speed > maxSpeed + 1e-9) return;
    speed = Math.min(maxSpeed, speed);
    const key = angle.toFixed(8) + '/' + speed.toFixed(6);
    if (seen.has(key)) return;
    seen.add(key);
    stats.evaluated++;
    const { events, final } = simulate(shoot(state, angle, speed), {
      tMax: opts.tMax ?? 20, recordEvery: 0,
    });
    if (events.at(-1)?.type === 'simultaneous') {
      stats.simultaneous++;
      return;
    }
    const impacts = events.filter(event => event.type === 'ball');
    const first = impacts[0];
    if (!first?.ids.includes('cue') || !first.ids.some(id => objects.some(ball => ball.id === id))) return;
    const pots = events.filter(event => event.type === 'pocket' && objects.some(ball => ball.id === event.ids[0]));
    const touched = new Set(impacts.flatMap(event => event.ids).filter(id => id !== 'cue')).size;
    const finalCue = final.balls.find(ball => ball.id === 'cue');
    const cueOnTable = !finalCue.potted && !finalCue.out && finalCue.x >= 0 && finalCue.x <= table.L &&
      finalCue.y >= 0 && finalCue.y <= table.W;
    const margin = pots.length ? Math.min(...pots.map(event => event.data.margin)) : 0;
    if (pots.length === 2 && cueOnTable && isAtRest(final)) {
      const pattern = events.filter(event => event.type !== 'stop').map(event =>
        event.type === 'pocket' ? event.ids[0] + '>' + event.pocket : event.ids.join('+')
      ).join(' / ');
      candidates.push({ angle, speed, events, pattern, margin });
      candidates.sort(compare);
      if (candidates.length > 12) candidates.pop();
    }
    if (cueOnTable && (pots.length || touched === 2)) {
      const bucket = Math.round(angle / angleStep) + '/' + Math.round(speed / speedStep);
      const entry = { angle, speed, rank: 3 * pots.length + touched + margin };
      if ((promising.get(bucket)?.rank ?? 0) < entry.rank) promising.set(bucket, entry);
    }
  }

  const speeds = [minSpeed, maxSpeed];
  for (let speed = speedStep; speed < maxSpeed; speed += speedStep) {
    if (speed >= minSpeed) speeds.push(speed);
  }
  for (const angle of firstContactAngles(cue, objects, angleStep, table)) {
    for (const speed of speeds) evaluate(angle, speed);
  }

  const seeds = [...promising.values()].sort((a, b) => b.rank - a.rank || a.speed - b.speed).slice(0, 24);
  for (const seed of seeds) {
    if (candidates[0] && seed.speed - speedStep > candidates[0].speed) continue;
    for (let i = -2; i <= 2; i++) {
      for (let j = -4; j <= 4; j++) {
        evaluate(seed.angle + i * angleStep / 2, seed.speed + j * speedStep / 4);
      }
    }
  }
  const fineSeeds = candidates.length
    ? candidates.slice(0, 4)
    : [...promising.values()].sort((a, b) => b.rank - a.rank || a.speed - b.speed).slice(0, 12);
  for (const seed of fineSeeds) {
    for (let i = -Math.ceil(angleStep / (2 * fineAngle)); i <= Math.ceil(angleStep / (2 * fineAngle)); i++) {
      for (let j = -4; j <= 2; j++) evaluate(seed.angle + i * fineAngle, seed.speed + j * speedStep / 20);
    }
  }

  if (candidates.length) return { success: true, best: candidates[0], candidates, reason: null, stats };
  return failure('not_found');
}
