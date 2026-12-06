import { TABLE, shoot, simulate } from './physics.js';

const TURN = 2 * Math.PI;
const DEG = Math.PI / 180;
const MAX_SPEED = 6;

export function ghostBall(objectBall, pocket) {
  const dx = pocket.x - objectBall.x;
  const dy = pocket.y - objectBall.y;
  const length = Math.hypot(dx, dy);
  if (!length) return { x: objectBall.x, y: objectBall.y };
  return {
    x: objectBall.x - 2 * TABLE.R * dx / length,
    y: objectBall.y - 2 * TABLE.R * dy / length,
  };
}

export function cutAngle(cueBall, objectBall, pocket) {
  const ghost = ghostBall(objectBall, pocket);
  const ix = ghost.x - cueBall.x;
  const iy = ghost.y - cueBall.y;
  const ox = pocket.x - objectBall.x;
  const oy = pocket.y - objectBall.y;
  return Math.abs(Math.atan2(ix * oy - iy * ox, ix * ox + iy * oy));
}

function aimingAngles(cue, objects) {
  const angles = [];
  for (const ball of objects) {
    angles.push(Math.atan2(ball.y - cue.y, ball.x - cue.x));
    for (const pocket of TABLE.pockets) {
      const ghost = ghostBall(ball, pocket);
      angles.push(Math.atan2(ghost.y - cue.y, ghost.x - cue.x));
    }
  }
  return angles;
}

function compare(a, b) {
  return a.speed - b.speed || b.margin - a.margin || a.angle - b.angle;
}

export function solve(state, opts = {}) {
  const maxSpeed = Math.min(MAX_SPEED, opts.maxSpeed ?? MAX_SPEED);
  const angleStep = opts.angleStep ?? 0.5 * DEG;
  const speedStep = opts.speedStep ?? 0.5;
  if (!Number.isFinite(angleStep) || angleStep <= 0 || !Number.isFinite(speedStep) || speedStep <= 0) {
    throw new RangeError('Search steps must be finite and positive');
  }
  const fineAngle = 0.02 * DEG;
  const stats = { evaluated: 0 };
  const candidates = [];
  const failure = reason => ({ success: false, best: null, candidates, reason, stats });
  const cue = state.balls.find(ball => ball.id === 'cue');
  const objects = state.balls.filter(ball => ball.id === 'b1' || ball.id === 'b2');
  if (!cue || objects.length !== 2 || cue.potted || objects.some(ball => ball.potted)) {
    return failure('blocked');
  }

  const a = TABLE.mu * TABLE.g;
  const minDistance = Math.max(0, Math.min(...objects.map(ball =>
    Math.hypot(ball.x - cue.x, ball.y - cue.y) - 2 * TABLE.R)));
  // Even lossless transfers of the launch energy cannot cover less than this
  // combined distance: the cue must make contact and each object must reach a pocket.
  const minTravel = minDistance + objects.reduce((sum, ball) => sum + Math.max(0,
    Math.min(...TABLE.pockets.map(pocket => Math.hypot(ball.x - pocket.x, ball.y - pocket.y) - pocket.rc))), 0);
  const minSpeed = Math.sqrt(2 * a * minTravel);
  if (maxSpeed < minSpeed || maxSpeed <= 0) return failure('speed_limit');

  const seen = new Set();
  const promising = new Map();
  let madeContact = false;
  let pottedOne = false;
  let reachedBoth = false;
  let cleanFirstPot = false;
  let consistentRightAngle = true;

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
    const impacts = events.filter(event => event.type === 'ball');
    const first = impacts[0];
    if (!first?.ids.includes('cue') || !first.ids.some(id => objects.some(ball => ball.id === id))) return;
    if (events.some(event => event.type === 'cushion' && event.ids.includes('cue') && event.t < first.t)) return;
    madeContact = true;
    const pots = events.filter(event => event.type === 'pocket' && event.ids[0] !== 'cue');
    const touched = new Set(impacts.flatMap(event => event.ids).filter(id => id !== 'cue')).size;
    reachedBoth ||= touched === 2;
    pottedOne ||= pots.length > 0;
    const scratch = final.balls.some(ball => ball.id === 'cue' && ball.potted);
    if (pots.length === 1 && impacts.length === 1 && !scratch) {
      cleanFirstPot = true;
      const cueIndex = first.ids.indexOf('cue');
      const outgoing = first.data.after[cueIndex];
      const origin = first.data.positions[cueIndex];
      const remaining = objects.find(ball => ball.id !== pots[0].ids[0]);
      const dx = remaining.x - origin.x;
      const dy = remaining.y - origin.y;
      const forward = dx * outgoing.vx + dy * outgoing.vy;
      const miss = Math.abs(dx * outgoing.vy - dy * outgoing.vx);
      consistentRightAngle &&= outgoing.speed > 0 &&
        (forward <= 0 || miss > 2 * TABLE.R * outgoing.speed);
    }
    const margin = pots.length ? Math.min(...pots.map(event => event.data.margin)) : 0;
    if (pots.length === 2 && !scratch) {
      const pattern = events.filter(event => event.type !== 'stop').map(event =>
        event.type === 'pocket' ? event.ids[0] + '>' + event.pocket : event.ids.join('+')
      ).join(' / ');
      candidates.push({ angle, speed, events, pattern, margin });
      candidates.sort(compare);
      if (candidates.length > 12) candidates.pop();
    }
    if (!scratch && (pots.length || touched === 2)) {
      const bucket = Math.round(angle / angleStep) + '/' + Math.round(speed / speedStep);
      const entry = { angle, speed, rank: 3 * pots.length + touched + margin };
      if ((promising.get(bucket)?.rank ?? 0) < entry.rank) promising.set(bucket, entry);
    }
  }

  const speeds = [minSpeed, maxSpeed];
  for (let speed = speedStep; speed < maxSpeed; speed += speedStep) {
    if (speed >= minSpeed) speeds.push(speed);
  }
  // A legal first impact must occur before the cue rebounds. Only sweep angles
  // whose straight ray intersects one of the stationary object balls.
  const windows = objects.map(ball => {
    const dx = ball.x - cue.x;
    const dy = ball.y - cue.y;
    return { center: Math.atan2(dy, dx), half: Math.asin(Math.min(1, 2 * TABLE.R / Math.hypot(dx, dy))) };
  });
  const angles = aimingAngles(cue, objects);
  for (const { center, half } of windows) {
    const divisions = Math.max(1, Math.ceil(2 * half / angleStep));
    for (let i = 0; i <= divisions; i++) angles.push(center - half + 2 * half * i / divisions);
  }
  for (const angle of angles) {
    if (!windows.some(({ center, half }) =>
      Math.abs(Math.atan2(Math.sin(angle - center), Math.cos(angle - center))) <= half + 1e-9)) continue;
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
  if (!madeContact) return failure('blocked');
  if (objects.some(ball => Math.min(ball.x, TABLE.L - ball.x, ball.y, TABLE.W - ball.y) <= TABLE.R + 1e-9)) {
    return failure('cushion_frozen');
  }
  if (pottedOne && !reachedBoth && cleanFirstPot && consistentRightAngle) return failure('ninety_degree_rule');
  return failure('not_found');
}
