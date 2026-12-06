import { TABLE, clearsPockets } from './physics.js';

export function randomLayout(rng) {
  const { L, W, R } = TABLE;
  const clearance = .001; // metres
  const inset = R + clearance;
  const balls = [];

  for (const id of ['cue', 'b1', 'b2']) {
    while (true) {
      const x = inset + rng() * (L - 2 * inset);
      const y = inset + rng() * (W - 2 * inset);
      if (!clearsPockets({ x, y }, clearance)) continue;
      if (balls.some(ball => Math.hypot(x - ball.x, y - ball.y) <= 2 * R + clearance)) continue;
      balls.push({ id, x, y });
      break;
    }
  }
  return balls;
}

export function shotPresets() {
  const { L, W, R } = TABLE;
  const contact = { x: L / 2, y: W - .25 };
  const corner = TABLE.pockets[5].mouth.midpoint;
  const secondDirection = Math.atan2(corner.y - contact.y, corner.x - (L - .30));
  return {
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
}
