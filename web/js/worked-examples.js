import { TABLE } from './tables.js';

const { L, W, R, mu, g } = TABLE;
// The paper examples use 0.1159 m for the corner mouth.
const cornerInset = .1159 / (2 * Math.sqrt(2));

function ballBeyondGhost(x, y, pocketX, pocketY) {
  const dx = pocketX - x;
  const dy = pocketY - y;
  const distance = Math.hypot(dx, dy);
  return { id: 'b2', x: x + 2 * R * dx / distance, y: y + 2 * R * dy / distance };
}

const slideArrivalX = .880;
const slideArrivalY = -.400;
const slideArrivalSpeed = Math.hypot(slideArrivalX, slideArrivalY);
const slideGhostY = .450 + 2 * R;

export const workedExamples = new Map([
  ['guide', {
    angle: 315,
    speed: 1.15,
    balls: [
      { id: 'cue', x: 1.27 - .400 / Math.sqrt(2), y: .500 + .400 / Math.sqrt(2) },
      { id: 'b1', x: 1.27, y: .500 - 2 * R },
      ballBeyondGhost(2, .500, L - cornerInset, cornerInset),
    ],
  }],
  ['slides', {
    angle: 360 + Math.atan2(slideArrivalY, slideArrivalX) * 180 / Math.PI,
    speed: Math.sqrt(slideArrivalSpeed ** 2 + 2 * mu * g * .300),
    balls: [
      { id: 'cue', x: 1.27 - .300 * slideArrivalX / slideArrivalSpeed,
        y: slideGhostY - .300 * slideArrivalY / slideArrivalSpeed },
      { id: 'b1', x: 1.27, y: .450 },
      ballBeyondGhost(1.80, slideGhostY, L - cornerInset, W - cornerInset),
    ],
  }],
]);
