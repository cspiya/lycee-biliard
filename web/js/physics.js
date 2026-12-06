import { TABLE } from './tables.js';
export { TABLE };

const EPS = 1e-9;
const SIMULTANEOUS_TOLERANCE = 1e-9; // seconds

export function distanceToMouth(point, { a, b, width }) {
  const fraction = ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / width ** 2;
  const t = Math.max(0, Math.min(1, fraction));
  return Math.hypot(point.x - a.x - t * (b.x - a.x), point.y - a.y - t * (b.y - a.y));
}

export function createState(balls, table = TABLE) {
  return {
    t: 0, table,
    balls: balls.map(({ id, x, y }) => ({ id, x, y, vx: 0, vy: 0, potted: false, out: false, pocket: null })),
  };
}

function cloneState(state) {
  return { ...state, balls: state.balls.map(ball => ({ ...ball })) };
}

export function isAtRest(state) {
  return state.balls.every(ball => ball.vx === 0 && ball.vy === 0);
}

export function shoot(state, angleRad, speed) {
  const shot = cloneState(state);
  const cue = shot.balls.find(ball => ball.id === 'cue');
  if (cue.out) return shot;
  cue.vx = speed * Math.cos(angleRad);
  cue.vy = speed * Math.sin(angleRad);
  return shot;
}

function motion(ball, deceleration) {
  const speed = Math.hypot(ball.vx, ball.vy);
  return speed > 0
    ? { speed, x: ball.vx / speed, y: ball.vy / speed, stop: speed / deceleration }
    : { speed: 0, x: 0, y: 0, stop: Infinity };
}

function distance(move, t, deceleration) {
  const elapsed = Math.min(t, move.stop);
  return elapsed * (move.speed - 0.5 * deceleration * elapsed);
}

function travelTime(length, speed, deceleration) {
  if (length <= 0) return 0;
  const remaining = speed * speed - 2 * deceleration * length;
  if (speed === 0 || remaining < -EPS) return Infinity;
  return 2 * length / (speed + Math.sqrt(Math.max(0, remaining)));
}

function circleEntry(x, y, ux, uy, radius) {
  const gap = x * x + y * y - radius * radius;
  if (gap <= 0) return 0;
  const toward = -(x * ux + y * uy);
  const discriminant = toward * toward - gap;
  if (toward <= 0 || discriminant < 0) return Infinity;
  return gap / (toward + Math.sqrt(discriminant));
}

function polynomial(coefficients, t) {
  return coefficients.reduceRight((value, term) => value * t + term, 0);
}

// Derivative roots partition a polynomial into monotone intervals.
function roots(coefficients, end, tolerance) {
  while (coefficients.length > 1 && coefficients.at(-1) === 0) coefficients.pop();
  if (coefficients.length === 1) return [];
  if (coefficients.length === 2) {
    const root = -coefficients[0] / coefficients[1];
    return root > 0 && root < end ? [root] : [];
  }
  const derivative = coefficients.slice(1).map((term, i) => term * (i + 1));
  const points = [0, ...roots(derivative, end, tolerance), end];
  const result = [];
  for (let i = 1; i < points.length; i++) {
    let lo = points[i - 1];
    let hi = points[i];
    const left = polynomial(coefficients, lo);
    const right = polynomial(coefficients, hi);
    if (i > 1 && Math.abs(left) <= 1e-14) result.push(lo);
    if (left * right >= 0) continue;
    while (hi - lo > tolerance) {
      const mid = (lo + hi) / 2;
      if (mid === lo || mid === hi) break;
      if (Math.sign(polynomial(coefficients, mid)) === Math.sign(left)) lo = mid;
      else hi = mid;
    }
    result.push((lo + hi) / 2);
  }
  return result;
}

function contactTime(a, b, ma, mb, horizon, deceleration, tolerance, diameter) {
  const x = b.x - a.x;
  const y = b.y - a.y;
  const gap = x * x + y * y - diameter * diameter;
  const vx = b.vx - a.vx;
  const vy = b.vy - a.vy;
  const approach = x * vx + y * vy;
  if (gap <= EPS && approach < -EPS) return 0;
  if (!ma.speed || !mb.speed) {
    if (!ma.speed && !mb.speed) return Infinity;
    if (gap <= 0) return Infinity;
    const mx = ma.speed ? -ma.x : mb.x;
    const my = ma.speed ? -ma.y : mb.y;
    return travelTime(circleEntry(x, y, mx, my, diameter), ma.speed || mb.speed, deceleration);
  }

  const reach = diameter + distance(ma, horizon, deceleration) + distance(mb, horizon, deceleration);
  if (x * x + y * y > reach * reach) return Infinity;
  const ax = 0.5 * deceleration * (ma.x - mb.x);
  const ay = 0.5 * deceleration * (ma.y - mb.y);
  const coefficients = [
    gap, 2 * approach, vx * vx + vy * vy + 2 * (x * ax + y * ay),
    2 * (vx * ax + vy * ay), ax * ax + ay * ay,
  ];
  const derivative = coefficients.slice(1).map((term, i) => term * (i + 1));
  const time = roots(coefficients, horizon, tolerance).find(t => polynomial(derivative, t) < -EPS);
  if (time !== undefined) return time;
  if (Math.abs(polynomial(coefficients, horizon)) <= 1e-12 && polynomial(derivative, horizon) < -EPS) {
    return horizon;
  }
  return Infinity;
}

function velocity(ball) {
  return { vx: ball.vx, vy: ball.vy, speed: Math.hypot(ball.vx, ball.vy) };
}

function mouthSide(point, { midpoint, outward }) {
  return (point.x - midpoint.x) * outward.x + (point.y - midpoint.y) * outward.y;
}

export function clearsPockets(point, clearance = 0, { pockets, R } = TABLE) {
  return pockets.every(({ mouth }) => mouthSide(point, mouth) < 0 &&
    Math.hypot(point.x - mouth.midpoint.x, point.y - mouth.midpoint.y) > mouth.width / 2 + R + clearance);
}

function* boundaries(ball, move, { pockets, rails, R }) {
  for (const pocket of pockets) {
    const { mouth } = pocket;
    const outgoing = move.x * mouth.outward.x + move.y * mouth.outward.y;
    if (outgoing <= EPS) continue;
    const length = -mouthSide(ball, mouth) / outgoing;
    if (length < -EPS) continue;
    const point = { x: ball.x + length * move.x, y: ball.y + length * move.y };
    if (distanceToMouth(point, mouth) <= EPS) {
      yield { length, type: 'pocket', pocket };
    }
  }

  for (const rail of rails) {
    const { axis, along, edge, line, outward, spans } = rail;
    const component = move[axis];
    if (component * outward > EPS) {
      const length = (line - ball[axis]) / component;
      const projection = ball[along] + length * move[along];
      if (length >= -EPS && spans.some(([lo, hi]) => projection >= lo && projection <= hi)) {
        yield { length, type: 'cushion', rail };
      }
      const exit = (edge - ball[axis]) / component;
      const point = { x: ball.x + exit * move.x, y: ball.y + exit * move.y };
      // Side mouths coincide with the edge. Let the mouth event own that crossing.
      if (!pockets.some(({ mouth }) => mouth.outward[axis] === outward && distanceToMouth(point, mouth) <= EPS)) {
        yield { length: exit, type: 'out', rail };
      }
    }

    // At each lip the ball contacts a point. Reflect along the line from
    // the lip to the centre, the same normal rule as on a straight cushion.
    for (const endpoint of spans.flat()) {
      const x = axis === 'x' ? edge : endpoint;
      const y = axis === 'y' ? edge : endpoint;
      const dx = ball.x - x;
      const dy = ball.y - y;
      const length = circleEntry(dx, dy, move.x, move.y, R);
      if (!Number.isFinite(length)) continue;
      const nx = dx + length * move.x;
      const ny = dy + length * move.y;
      if (move.x * nx + move.y * ny >= -EPS) continue;
      // The flat face owns the shared endpoint seam.
      if (Math.abs(along === 'y' ? ny : nx) <= EPS && component * outward > EPS) continue;
      const norm = Math.hypot(nx, ny);
      yield { length, type: 'cushion', rail, normal: { x: nx / norm, y: ny / norm } };
    }
  }
}

export function firstBoundaryDistance(ball, move, table = TABLE) {
  return Math.min(Infinity, ...Array.from(boundaries(ball, move, table), event => Math.max(0, event.length)));
}

function impulseConflicts(balls, changes, table) {
  const diameter = 2 * table.R;
  const ids = new Set();
  for (const [original, ball] of changes) {
    const move = motion(ball, 1);
    if (move.speed && Array.from(boundaries(ball, move, table)).some(event =>
      event.type === 'cushion' && event.length <= EPS)) ids.add(ball.id);
    for (const other of balls) {
      if (other === original || other.potted || other.out) continue;
      const target = changes.get(other) ?? other;
      const x = target.x - ball.x;
      const y = target.y - ball.y;
      if (Math.hypot(x, y) <= diameter + EPS
          && x * (ball.vx - target.vx) + y * (ball.vy - target.vy) > EPS) {
        ids.add(ball.id);
        ids.add(other.id);
      }
    }
  }
  return ids;
}

function resolve(event, t, table) {
  const { type, ball, other, pocket, rail } = event;
  const result = { t, type, ids: other ? [ball.id, other.id] : [ball.id] };
  if (type === 'ball') {
    const separation = Math.hypot(other.x - ball.x, other.y - ball.y);
    const x = (other.x - ball.x) / separation;
    const y = (other.y - ball.y) / separation;
    const closingSpeed = (ball.vx - other.vx) * x + (ball.vy - other.vy) * y;
    if (!(closingSpeed > EPS)) return null;
    const impulse = (1 + (table.ballRestitution ?? TABLE.ballRestitution)) / 2 * closingSpeed;
    const before = [velocity(ball), velocity(other)];
    ball.vx -= impulse * x;
    ball.vy -= impulse * y;
    other.vx += impulse * x;
    other.vy += impulse * y;
    for (const member of [ball, other]) {
      if (Math.hypot(member.vx, member.vy) < EPS) member.vx = member.vy = 0;
    }
    result.data = {
      normal: { x, y }, before, after: [velocity(ball), velocity(other)],
      positions: [{ x: ball.x, y: ball.y }, { x: other.x, y: other.y }],
    };
    if (before.some(member => member.speed === 0)) {
      const striker = before[0].speed ? 0 : 1;
      const incoming = before[striker];
      const projection = (incoming.vx * x + incoming.vy * y) * (striker === 0 ? 1 : -1);
      result.data.cutAngle = Math.acos(Math.max(-1, Math.min(1, projection / incoming.speed)));
    }
  } else if (type === 'cushion') {
    const before = velocity(ball);
    if (event.normal) {
      const { x, y } = event.normal;
      const impulse = (1 + table.e) * (ball.vx * x + ball.vy * y);
      ball.vx -= impulse * x;
      ball.vy -= impulse * y;
    } else {
      ball[rail.axis] = rail.line;
      ball['v' + rail.axis] *= -table.e;
    }
    result.data = { rail: rail.name, before, after: velocity(ball) };
  } else {
    if (type === 'pocket') {
      const move = velocity(ball);
      const { a, b } = pocket.mouth;
      const clearance = Math.min(Math.hypot(ball.x - a.x, ball.y - a.y),
        Math.hypot(ball.x - b.x, ball.y - b.y)) - table.R;
      result.pocket = ball.pocket = pocket.name;
      result.data = { margin: Math.max(0, clearance), speed: move.speed };
      ball.potted = true;
    } else if (type === 'out') {
      ball[rail.axis] = rail.edge;
      ball.out = true;
      result.data = { rail: rail.name, speed: Math.hypot(ball.vx, ball.vy) };
    }
    ball.vx = ball.vy = 0;
  }
  return result;
}

// The norm of all ball velocities drops at least as fast as one rolling
// ball and cannot increase at impact. Leave one second of margin.
export function shotTimeLimit(speed, table = TABLE) {
  return speed / (table.mu * table.g) + 1;
}

export function simulate(state, { dt = 0.001, tMax = 20, recordEvery = 0.01, captureTransitions = false } = {}) {
  const final = cloneState(state);
  const { balls, table = TABLE } = final;
  const { L, W, R, mu, g } = table;
  // Keep frame and state arrays in input order. Scan events in a fixed order.
  const eventOrder = balls.map((_, i) => i).sort((i, j) => {
    const a = balls[i].id;
    const b = balls[j].id;
    if (a === b) return 0;
    if (a === 'cue') return -1;
    if (b === 'cue') return 1;
    return a < b ? -1 : 1;
  });
  const frames = [];
  const events = [];
  const end = final.t + tMax;
  const deceleration = mu * g;
  const tolerance = dt > 0 ? Math.max(1e-13, Math.min(1e-10, dt * 1e-6)) : 1e-10;
  const frame = () => ({
    t: final.t, balls: balls.map(({ id, x, y, vx, vy, potted, out }) => ({ id, x, y, vx, vy, potted, out })),
  });
  const recording = Number.isFinite(recordEvery) && recordEvery > 0;
  const start = final.t;
  let sample = 0;
  if (recording) frames.push(frame());

  // Advance between physical events. Frame sampling never changes the trajectory.
  while (true) {
    const moves = balls.map(ball => motion(ball, deceleration));
    const remainingTime = Math.max(0, end - final.t);
    const interval = Math.min(remainingTime, ...moves.map(move => move.stop));
    let horizon = interval;
    let next = null;
    const contacts = [];
    const select = (time, priority, event) => {
      if (time > interval + EPS || !Number.isFinite(time)) return;
      const candidate = { ...event, time, priority };
      if (event.type !== 'stop') contacts.push(candidate);
      if (next && (time > next.time || (time === next.time && priority >= next.priority))) return;
      horizon = Math.min(time, remainingTime);
      next = candidate;
    };

    for (const i of eventOrder) {
      const ball = balls[i];
      const move = moves[i];
      if (ball.potted || ball.out) continue;
      if (!move.speed) continue;
      select(move.stop, 3, { type: 'stop', ball });
      for (const boundary of boundaries(ball, move, table)) {
        const priority = boundary.type === 'pocket' ? 0 : boundary.type === 'out' ? 1 : 2;
        select(travelTime(boundary.length, move.speed, deceleration), priority, { ...boundary, ball });
      }
    }

    // Include the tie window beyond the first boundary, within the interval
    // where both balls still follow their current motion equations.
    const pairHorizon = Math.min(interval, horizon + SIMULTANEOUS_TOLERANCE);
    for (let first = 0; first < eventOrder.length; first++) {
      const i = eventOrder[first];
      if (balls[i].potted || balls[i].out) continue;
      for (let second = first + 1; second < eventOrder.length; second++) {
        const j = eventOrder[second];
        if (balls[j].potted || balls[j].out) continue;
        const time = contactTime(balls[i], balls[j], moves[i], moves[j], pairHorizon, deceleration, tolerance, 2 * R);
        if (time <= pairHorizon) {
          const dx = balls[j].x + moves[j].x * distance(moves[j], time, deceleration)
            - balls[i].x - moves[i].x * distance(moves[i], time, deceleration);
          const dy = balls[j].y + moves[j].y * distance(moves[j], time, deceleration)
            - balls[i].y - moves[i].y * distance(moves[i], time, deceleration);
          const s1 = Math.max(0, moves[i].speed - deceleration * time);
          const s2 = Math.max(0, moves[j].speed - deceleration * time);
          if (dx * (s1 * moves[i].x - s2 * moves[j].x)
              + dy * (s1 * moves[i].y - s2 * moves[j].y) > EPS) {
            select(time, 1, { type: 'ball', ball: balls[i], other: balls[j] });
          }
        }
      }
    }
    // Stops change the motion equations but do not count as contacts.
    const tiedContacts = next && next.type !== 'stop'
      ? contacts.filter(contact => contact.time - next.time <= SIMULTANEOUS_TOLERANCE)
      : [];
    const counts = new Map();
    for (const { ball, other } of tiedContacts) {
      counts.set(ball, (counts.get(ball) ?? 0) + 1);
      if (other) counts.set(other, (counts.get(other) ?? 0) + 1);
    }
    const simultaneous = tiedContacts.filter(({ ball, other }) => counts.get(ball) > 1 || counts.get(other) > 1);

    if (!next && !moves.some(move => move.speed)) break;
    if (recording) {
      for (let t = start + (sample + 1) * recordEvery; t < final.t + horizon - EPS;
        t = start + (sample + 1) * recordEvery) {
        frames.push({
          t,
          balls: balls.map(({ id, x, y, potted, out }, i) => {
            const move = moves[i];
            const length = distance(move, t - final.t, deceleration);
            const speed = Math.max(0, move.speed - deceleration * (t - final.t));
            return { id, x: x + length * move.x, y: y + length * move.y,
              vx: speed * move.x, vy: speed * move.y, potted, out };
          }),
        });
        sample++;
      }
    }

    balls.forEach((ball, i) => {
      const move = moves[i];
      const length = distance(move, horizon, deceleration);
      ball.x += length * move.x;
      ball.y += length * move.y;
      const remaining = Math.max(0, move.speed - deceleration * horizon);
      ball.vx = remaining * move.x;
      ball.vy = remaining * move.y;
    });
    final.t += horizon;
    // Replay records both sides of a transition at the same timestamp.
    if (recording && captureTransitions && next) frames.push(frame());
    if (simultaneous.length > 1) {
      const ids = [...new Set(simultaneous.flatMap(({ ball, other }) => other ? [ball.id, other.id] : [ball.id]))].sort();
      events.push({ t: final.t, type: 'simultaneous', ids });
      break;
    }
    if (next?.type === 'ball' || next?.type === 'cushion') {
      // Check resting contacts against the proposed velocities before changing the live state.
      const { ball, other } = next;
      const changes = new Map([[ball, { ...ball }]]);
      if (other) changes.set(other, { ...other });
      const event = resolve({ ...next, ball: changes.get(ball), other: changes.get(other) }, final.t, table);
      if (event) {
        const conflicts = impulseConflicts(balls, changes, table);
        if (conflicts.size) {
          const ids = [...new Set([...event.ids, ...conflicts])].sort();
          events.push({ t: final.t, type: 'simultaneous', ids });
          break;
        }
        for (const [original, updated] of changes) Object.assign(original, updated);
        events.push(event);
      }
    } else if (next) {
      const event = resolve(next, final.t, table);
      if (event) events.push(event);
    }
    for (const i of eventOrder) {
      const ball = balls[i];
      if (ball === next?.ball || ball === next?.other || !moves[i].speed) continue;
      if (horizon >= moves[i].stop - EPS) {
        ball.vx = ball.vy = 0;
        events.push({ t: final.t, type: 'stop', ids: [ball.id] });
      }
    }
    const onSample = start + (sample + 1) * recordEvery <= final.t + EPS;
    if (recording && (onSample || (captureTransitions && next))) frames.push(frame());
    if (recording && onSample) sample++;
    if (!next || final.t >= end) break;
  }
  if (recording && frames.at(-1).t < final.t) frames.push(frame());
  for (const ball of balls) {
    if (!ball.potted && !(ball.x >= -EPS && ball.x <= L + EPS && ball.y >= -EPS && ball.y <= W + EPS)) {
      throw new Error('Ball left the table: ' + ball.id);
    }
  }
  return { frames, events, final };
}
