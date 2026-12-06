import { TABLE, distanceToMouth, isAtRest, shoot, simulate, shotTimeLimit } from './physics.js';

const TURN = 2 * Math.PI;
const DEG = Math.PI / 180;
const MAX_SPEED = 6;

export function minimumLaunchSpeed(cue, objects, table = TABLE) {
  const a = table.mu * table.g;
  const minDistance = Math.max(0, Math.min(...objects.map(ball =>
    Math.hypot(ball.x - cue.x, ball.y - cue.y) - 2 * table.R)));
  // Even lossless transfers of the launch energy cannot cover less than this
  // combined distance: the cue must make contact and each object must reach a pocket.
  const minTravel = minDistance + objects.reduce((sum, ball) => sum + Math.max(0,
    Math.min(...table.pockets.map(pocket => distanceToMouth(ball, pocket.mouth)))), 0);
  return Math.sqrt(2 * a * minTravel);
}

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

function outcome(first, pots, events) {
  const cushions = { cue: 0, b1: 0, b2: 0 };
  for (const event of events) {
    if (event === pots[1]) break;
    if (event.type === 'cushion') cushions[event.ids[0]]++;
  }
  const potOrder = pots.map(event => event.ids[0]);
  const pockets = Object.fromEntries(pots.map(event => [event.ids[0], event.pocket]));
  const firstHit = first.ids.find(id => id !== 'cue');
  return { firstHit, pockets, potOrder, cushions };
}

function mergeAngles(intervals) {
  const merged = [];
  for (const { start, end } of intervals.sort((a, b) => a.start - b.start || a.end - b.end)) {
    const last = merged.at(-1);
    if (last && start <= last.end + 1e-8) last.end = Math.max(last.end, end);
    else merged.push({ start, end });
  }
  // Join across the seam. A wrapping interval ends above one full turn.
  if (merged.length > 1 && merged[0].start === 0 && merged.at(-1).end === TURN) {
    const first = merged.shift();
    merged.at(-1).end = TURN + first.end;
  }
  return merged;
}

function byTolerance(a, b) {
  return b.robustness.angleDegrees - a.robustness.angleDegrees ||
    b.robustness.speed - a.robustness.speed || compare(a.representative, b.representative);
}

// Check the interior of each coarse step before advancing. The first
// failed probe ends the sampled region connected to the center.
export function traceSampledSlice(center, step, axis, matches) {
  const resolution = axis === 'angle' ? 0.005 * DEG : 0.0025;
  const subdivisions = Math.ceil(step / resolution);
  const spacing = step / subdivisions;
  return [-1, 1].map(direction => {
    let inside = center;
    for (let i = 1; i <= 32 * subdivisions; i++) {
      const next = center + direction * spacing * i;
      if (matches(next)) {
        inside = next;
        continue;
      }
      let outside = next;
      for (let j = 0; j < 8; j++) {
        const middle = (inside + outside) / 2;
        if (matches(middle)) inside = middle;
        else outside = middle;
      }
      break;
    }
    return inside;
  });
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
  const stats = { evaluated: 0, simultaneous: 0, incomplete: 0 };
  const candidates = [];
  let collectingCandidates = true;
  const failure = reason => ({ success: false, best: null, candidates, reason, stats, families: [] });
  const cue = state.balls.find(ball => ball.id === 'cue');
  const objects = state.balls.filter(ball => ball.id === 'b1' || ball.id === 'b2');
  if (!cue || objects.length !== 2 || cue.potted || cue.out ||
      objects.some(ball => ball.potted || ball.out)) {
    return failure('not_found');
  }

  const minSpeed = minimumLaunchSpeed(cue, objects, table);
  if (maxSpeed < minSpeed || maxSpeed <= 0) return failure('speed_limit');

  const seen = new Map();
  const groups = new Map();
  const promising = new Map();
  function evaluate(angle, speed) {
    angle = ((angle % TURN) + TURN) % TURN;
    if (speed < minSpeed - 1e-9 || speed <= 0 || speed > maxSpeed + 1e-9) return;
    speed = Math.min(maxSpeed, speed);
    const key = angle.toFixed(8) + '/' + speed.toFixed(6);
    if (seen.has(key)) return seen.get(key);
    seen.set(key, undefined);
    stats.evaluated++;
    const { events, final } = simulate(shoot(state, angle, speed), {
      tMax: opts.tMax ?? shotTimeLimit(speed, table), recordEvery: 0,
    });
    if (events.at(-1)?.type === 'simultaneous') {
      stats.simultaneous++;
      return;
    }
    const completed = isAtRest(final);
    if (!completed) stats.incomplete++;
    const impacts = events.filter(event => event.type === 'ball');
    const first = impacts[0];
    if (!first?.ids.includes('cue') || !first.ids.some(id => objects.some(ball => ball.id === id))) return;
    const pots = events.filter(event => event.type === 'pocket' && objects.some(ball => ball.id === event.ids[0]));
    const touched = new Set(impacts.flatMap(event => event.ids).filter(id => id !== 'cue')).size;
    const finalCue = final.balls.find(ball => ball.id === 'cue');
    const cueOnTable = !finalCue.potted && !finalCue.out && finalCue.x >= 0 && finalCue.x <= table.L &&
      finalCue.y >= 0 && finalCue.y <= table.W;
    const margin = pots.length ? Math.min(...pots.map(event => event.data.margin)) : 0;
    let sample;
    if (pots.length === 2 && cueOnTable && completed) {
      const pattern = events.filter(event => event.type !== 'stop').map(event =>
        event.type === 'pocket' ? event.ids[0] + '>' + event.pocket : event.ids.join('+')
      ).join(' / ');
      const signature = outcome(first, pots, events);
      const id = JSON.stringify(signature);
      if (!groups.has(id)) groups.set(id, { signature, samples: [], intervals: [] });
      sample = { id, shot: { angle, speed, events, pattern, margin } };
      groups.get(id).samples.push(sample.shot);
      seen.set(key, sample);
      if (collectingCandidates) {
        candidates.push(sample.shot);
        candidates.sort(compare);
        if (candidates.length > 12) candidates.pop();
      }
    }
    if (collectingCandidates && cueOnTable && (pots.length || touched === 2)) {
      const bucket = Math.round(angle / angleStep) + '/' + Math.round(speed / speedStep);
      const entry = { angle, speed, rank: 3 * pots.length + touched + margin };
      if ((promising.get(bucket)?.rank ?? 0) < entry.rank) promising.set(bucket, entry);
    }
    return sample;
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

  if (!groups.size) return failure('not_found');
  collectingCandidates = false;

  function trace(id, shot, axis, step) {
    const matches = value => (axis === 'angle'
      ? evaluate(value, shot.speed)
      : evaluate(shot.angle, value))?.id === id;
    return traceSampledSlice(shot[axis], step, axis, matches);
  }

  const angleProbe = Math.min(angleStep / 4, 0.05 * DEG);
  const speedProbe = Math.min(speedStep / 2, 0.2);
  // Outcome changes can reveal additional families. Keep those verified
  // samples without launching a new round of traces for each discovery.
  for (const [id, group] of [...groups]) {
    // Spread refinement across the speed range and keep its cost bounded.
    const ordered = group.samples.slice().sort(compare);
    const count = Math.min(5, ordered.length);
    for (let i = 0; i < count; i++) {
      const seed = ordered[Math.round(i * (ordered.length - 1) / Math.max(1, count - 1))];
      const [left, right] = trace(id, seed, 'angle', angleProbe);
      group.intervals.push({ start: left, end: right });
      const middleAngle = (left + right) / 2;
      const angularCenter = evaluate(middleAngle, seed.speed);
      const base = angularCenter?.id === id ? angularCenter.shot : seed;
      const [slow, fast] = trace(id, base, 'speed', speedProbe);
      const middleSpeed = evaluate(base.angle, (slow + fast) / 2);
      const centered = middleSpeed?.id === id ? middleSpeed.shot : base;
      const [start, end] = trace(id, centered, 'angle', angleProbe);
      group.intervals.push({ start, end });

      const midpoint = evaluate((start + end) / 2, centered.speed);
      const representative = midpoint?.id === id ? midpoint.shot : centered;
      const [leftLimit, rightLimit] = trace(id, representative, 'angle', angleProbe);
      const [min, max] = trace(id, representative, 'speed', speedProbe);
      group.intervals.push({ start: leftLimit, end: rightLimit });
      const robustness = {
        angleDegrees: Math.min(representative.angle - leftLimit, rightLimit - representative.angle) / DEG,
        speed: Math.min(representative.speed - min, max - representative.speed),
      };
      const region = { representative, robustness };
      if (!group.region || byTolerance(region, group.region) < 0) group.region = region;
    }
  }

  const families = [...groups.values()].map(({ signature, samples, intervals, region }) => {
    for (const { angle } of samples) intervals.push({ start: angle, end: angle });
    const angleIntervals = mergeAngles(intervals.flatMap(({ start, end }) => {
      if (start < 0) return [{ start: start + TURN, end: TURN }, { start: 0, end }];
      if (end >= TURN) return [{ start, end: TURN }, { start: 0, end: end - TURN }];
      return [{ start, end }];
    }));
    let min = Infinity;
    let max = -Infinity;
    for (const { speed } of samples) {
      min = Math.min(min, speed);
      max = Math.max(max, speed);
    }
    const fallback = {
      representative: samples[Math.floor(samples.length / 2)],
      robustness: { angleDegrees: 0, speed: 0 },
    };
    return { signature, angleIntervals, speedInterval: { min, max }, ...(region ?? fallback) };
  }).sort(byTolerance);
  return { success: true, best: families[0].representative, candidates, reason: null, stats, families };
}
