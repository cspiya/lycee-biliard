import { TABLE, clearsPockets } from './physics.js';

export function randomLayout(rng, table = TABLE) {
  const { L, W, R } = table;
  const clearance = .001; // metres
  const inset = R + clearance;
  const balls = [];

  for (const id of ['cue', 'b1', 'b2']) {
    while (true) {
      const x = inset + rng() * (L - 2 * inset);
      const y = inset + rng() * (W - 2 * inset);
      if (!clearsPockets({ x, y }, clearance, table)) continue;
      if (balls.some(ball => Math.hypot(x - ball.x, y - ball.y) <= 2 * R + clearance)) continue;
      balls.push({ id, x, y });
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
  return {
    solvable: {
      angle: 45, speed: 1.15 * Math.sqrt(scale),
      balls: [
        { id: 'cue', x: contact.x - cueOffset, y: contact.y - cueOffset },
        { id: 'b1', x: contact.x, y: contact.y + 2 * R },
        { id: 'b2', x: L - endOffset + 2 * R * Math.cos(secondDirection), y: contact.y + 2 * R * Math.sin(secondDirection) }
      ]
    },
    impossible: {
      angle: 0, speed: .75 * Math.sqrt(scale), maxSpeed: .75 * Math.sqrt(scale),
      balls: [
        { id: 'cue', x: endOffset, y: W / 2 },
        { id: 'b1', x: L / 2, y: W / 2 },
        { id: 'b2', x: L - endOffset, y: W / 2 }
      ]
    }
  };
}
