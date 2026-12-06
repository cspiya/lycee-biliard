import { clearsPockets } from './physics.js';
import { TABLE, tables } from './tables.js';

const millimetre = value => Math.round(value * 1000) / 1000;
const exactLayout = balls => balls.map(({ id, x, y }) => ({ id, x: millimetre(x), y: millimetre(y) }));

export function randomLayout(rng, table = TABLE) {
  const { L, W, R } = table;
  const clearance = .001; // metres
  const inset = R + clearance;
  const balls = [];

  for (const id of ['cue', 'b1', 'b2']) {
    while (true) {
      const x = millimetre(inset + rng() * (L - 2 * inset));
      const y = millimetre(inset + rng() * (W - 2 * inset));
      const point = { id, x, y };
      if (coordinateError(point, balls, table, clearance)) continue;
      balls.push(point);
      break;
    }
  }
  return balls;
}

export function shotPresets(table = TABLE) {
  const { L, W, R } = table;
  const scale = L / TABLE.L;
  const endOffset = .30 * scale;
  const cueOffset = .37 * scale;
  const contact = { x: L / 2, y: W - .25 * W / TABLE.W };
  const corner = table.pockets[5].mouth.midpoint;
  const secondDirection = Math.atan2(corner.y - contact.y, corner.x - (L - endOffset));
  const speed = 1.15 * Math.sqrt(scale);
  // The narrower snooker mouth needs a small aim adjustment on the millimetre grid.
  const solvable = L === tables['snooker-12'].L ? {
    angle: 45.03245, speed,
    balls: [
      { id: 'cue', x: 1.265, y: .908 },
      { id: 'b1', x: 1.784, y: 1.480 },
      { id: 'b2', x: 3.196, y: 1.459 },
    ],
  } : {
    angle: 45, speed,
    balls: exactLayout([
      { id: 'cue', x: contact.x - cueOffset, y: contact.y - cueOffset },
      { id: 'b1', x: contact.x, y: contact.y + 2 * R },
      { id: 'b2', x: L - endOffset + 2 * R * Math.cos(secondDirection), y: contact.y + 2 * R * Math.sin(secondDirection) }
    ]),
  };
  const frozenX = millimetre(L / 4);
  // Keep the rail and ball contacts exact rather than snapping them to the millimetre grid.
  const frozenBall = (id, offset) => ({ id, x: Number((frozenX + offset).toFixed(6)), y: R });
  return {
    solvable,
    impossible: {
      angle: 25,
      speed: 6,
      balls: [frozenBall('cue', 0), frozenBall('b1', -2 * R), frozenBall('b2', 2 * R)],
    },
  };
}

export function coordinateError(point, balls, table = TABLE, clearance = 0) {
  const { L, W, R } = table;
  const { id, x, y } = point;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 'coordinateNumber';
  if (x < R || x > L - R || y < R || y > W - R) return 'coordinateBounds';
  if (!clearsPockets(point, clearance, table)) return 'coordinatePocket';
  // Subtraction can round a touching pair slightly below one diameter.
  if (balls.some(ball => ball.id !== id && Math.hypot(x - ball.x, y - ball.y) < 2 * R + clearance - 1e-12)) {
    return 'coordinateOverlap';
  }
}

export function editCoordinate(balls, id, axis, value, table) {
  const ball = balls.find(ball => ball.id === id);
  const point = { ...ball, [axis]: value };
  const error = coordinateError(point, balls, table);
  return error ? { balls, error } : { balls: balls.map(item => item === ball ? point : item) };
}

export function isValidLayout(balls, table = TABLE) {
  return balls.every(ball => !coordinateError(ball, balls, table));
}
