import { TABLE, createState, firstBoundaryDistance, simulate } from './physics.js';

const step = Math.PI / 720;
const epsilon = 1e-9;

const direction = angle => ({ x: Math.cos(angle), y: Math.sin(angle) });
const dot = (a, b) => a.x * b.x + a.y * b.y;
const offset = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const advance = (point, ray, distance) => ({ x: point.x + ray.x * distance, y: point.y + ray.y * distance });

function distanceToPath(point, start, ray, length) {
  const along = Math.max(0, Math.min(length, dot(offset(point, start), ray)));
  const delta = offset(point, advance(start, ray, along));
  return Math.hypot(delta.x, delta.y);
}

// For a side pocket the upstream jaw needs R / sin(angle) of mouth width,
// and the downstream jaw needs R at the crossing.
export function minimumApproachAngle(pocketName, { pockets, R } = TABLE) {
  const pocket = pockets.find(item => item.name === pocketName);
  return pocket?.mouth.outward.x === 0 ? Math.asin(R / (pocket.mouth.width - R)) : null;
}

export function mouthCrossing(origin, mouth, angle) {
  const ray = direction(angle);
  const length = dot(offset(mouth.midpoint, origin), mouth.outward) / dot(ray, mouth.outward);
  return advance(origin, ray, length);
}

function cueCanReach(cue, ghost, ray, obstacles, table) {
  if (!cue) return false;
  const delta = offset(ghost, cue);
  const length = Math.hypot(delta.x, delta.y);
  if (dot(delta, ray) <= epsilon) return false;
  const travel = { x: delta.x / length, y: delta.y / length };
  return firstBoundaryDistance(cue, travel, table) > length + epsilon &&
    obstacles.every(ball => distanceToPath(ball, cue, travel, length) >= 2 * table.R - epsilon);
}

// Sample the fan between the geometric mouth endpoints. Angles are radians,
// increasing counterclockwise from +x, and remain continuous across 0/2π.
export function acceptanceRange(state, ballId, pocketName) {
  const table = state.table ?? TABLE;
  const { R, L, W, pockets, mu, g } = table;
  const speed = Math.sqrt(2 * mu * g * (Math.hypot(L, W) + R));
  const pocket = pockets.find(item => item.name === pocketName);
  const active = state.balls.filter(ball => !ball.potted && !ball.out);
  const ball = active.find(item => item.id === ballId);
  const empty = { intervals: [], rejected: [], ghostIntervals: [], direct: false };
  if (!ball || ballId === 'cue' || !pocket) return empty;

  const { mouth } = pocket;
  const depth = dot(offset(mouth.midpoint, ball), mouth.outward);
  if (depth <= epsilon) return empty;
  const minimum = minimumApproachAngle(pocketName, table);
  const cue = active.find(item => item.id === 'cue');
  const obstacles = active.filter(item => item !== ball && item !== cue);
  const initial = createState(active, table);
  const moving = initial.balls.find(item => item.id === ballId);

  function classify(angle) {
    const ray = direction(angle);
    const normal = dot(ray, mouth.outward);
    if (minimum !== null && normal < Math.sin(minimum) - epsilon) return 'flat';
    const length = depth / normal;
    if ([mouth.a, mouth.b].some(jaw => distanceToPath(jaw, ball, ray, length) < R - epsilon)) return 'jaw';

    moving.vx = speed * ray.x;
    moving.vy = speed * ray.y;
    const arrival = 2 * length / (speed + Math.sqrt(Math.max(0, speed ** 2 - 2 * mu * g * length)));
    const { events } = simulate(initial, { tMax: arrival + 1e-7, recordEvery: 0 });
    const first = events[0];
    if (first?.type === 'ball') return 'blocked';
    if (first?.type === 'simultaneous') return 'simultaneous';
    if (first?.type !== 'pocket' || first.pocket !== pocketName) return 'jaw';
    const ghost = advance(ball, ray, -2 * R);
    return cueCanReach(cue, ghost, ray, obstacles, table) ? 'direct' : 'pot';
  }

  const normalAngle = Math.atan2(mouth.outward.y, mouth.outward.x);
  const relativeAngle = jaw => {
    const delta = offset(jaw, ball);
    return Math.atan2(mouth.outward.x * delta.y - mouth.outward.y * delta.x, dot(delta, mouth.outward));
  };
  const ends = [relativeAngle(mouth.a), relativeAngle(mouth.b)].sort((a, b) => a - b);
  const start = normalAngle + ends[0];
  const end = normalAngle + ends[1];
  const bearing = point => normalAngle + relativeAngle(point);
  const limits = [start, end];
  // Include geometric transitions so a narrow opening between shadows is sampled.
  for (const [point, radius] of [
    [mouth.a, R], [mouth.b, R],
    ...active.filter(item => item !== ball).map(item => [item, 2 * R])
  ]) {
    const distance = Math.hypot(point.x - ball.x, point.y - ball.y);
    if (distance < radius) continue;
    const spread = Math.asin(radius / distance);
    for (const sign of [-1, 1]) {
      const angle = bearing(point) + sign * spread;
      if (angle > start && angle < end) limits.push(angle);
    }
  }
  for (const [a, b] of [[mouth.a, mouth.b], [mouth.b, mouth.a]]) {
    limits.push(bearing(advance(a, offset(b, a), R / mouth.width)));
  }
  limits.sort((a, b) => a - b);
  const count = Math.max(2, 2 * Math.ceil((end - start) / (2 * step)));
  const angles = limits.slice(1).map((angle, i) => (limits[i] + angle) / 2);
  for (let i = 1; i <= count; i++) angles.push(start + (end - start) * i / count);
  angles.sort((a, b) => a - b);
  const segments = [];
  let previous = start;
  let segmentStart = start;
  let kind = classify(start);
  for (const angle of angles) {
    const next = classify(angle);
    if (next !== kind) {
      let lo = previous;
      let hi = angle;
      for (let j = 0; j < 12; j++) {
        const mid = (lo + hi) / 2;
        if (classify(mid) === kind) lo = mid;
        else hi = mid;
      }
      const boundary = (lo + hi) / 2;
      segments.push({ start: segmentStart, end: boundary, kind });
      segmentStart = boundary;
      kind = next;
    }
    previous = angle;
  }
  segments.push({ start: segmentStart, end, kind });

  const intervals = [];
  const rejected = [];
  const ghostIntervals = [];
  for (const segment of segments) {
    const { start, end, kind } = segment;
    if (kind !== 'pot' && kind !== 'direct') {
      rejected.push({ start, end, reason: kind });
      continue;
    }
    ghostIntervals.push({ start, end, direct: kind === 'direct' });
    if (intervals.at(-1)?.end === start) intervals.at(-1).end = end;
    else intervals.push({ start, end });
  }
  return { intervals, rejected, ghostIntervals, direct: ghostIntervals.some(interval => interval.direct) };
}
