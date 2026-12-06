import { TABLE } from './physics.js';

export function randomLayout(rng) {
  const { L, W, R, pockets } = TABLE;
  const clearance = .001; // metres
  const inset = R + clearance;
  const balls = [];

  for (const id of ['cue', 'b1', 'b2']) {
    while (true) {
      const x = inset + rng() * (L - 2 * inset);
      const y = inset + rng() * (W - 2 * inset);
      if (pockets.some(pocket => Math.hypot(x - pocket.x, y - pocket.y) <= pocket.rc + R + clearance)) continue;
      if (balls.some(ball => Math.hypot(x - ball.x, y - ball.y) <= 2 * R + clearance)) continue;
      balls.push({ id, x, y });
      break;
    }
  }
  return balls;
}
