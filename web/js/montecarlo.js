import { createState, isAtRest, shoot, simulate, shotTimeLimit } from './physics.js';

export function wilsonInterval(successes, count) {
  const z = 1.959963984540054;
  const frequency = successes / count;
  const adjustment = z * z / count;
  const center = (frequency + adjustment / 2) / (1 + adjustment);
  const radius = z * Math.sqrt((frequency * (1 - frequency) + adjustment / 4) / count) / (1 + adjustment);
  return [successes === 0 ? 0 : center - radius, successes === count ? 1 : center + radius];
}

export function isLegalSuccess({ final, events }) {
  const first = events.find(event => event.type === 'ball');
  const cue = final.balls.find(ball => ball.id === 'cue');
  const { L, W } = final.table;
  const potted = id => final.balls.some(ball => ball.id === id && ball.potted);
  return events.at(-1)?.type !== 'simultaneous' && isAtRest(final)
    && !cue.potted && !cue.out && cue.x >= 0 && cue.x <= L && cue.y >= 0 && cue.y <= W
    && Boolean(first?.ids.includes('cue'))
    && first.ids.some(id => id === 'b1' || id === 'b2') && potted('b1') && potted('b2');
}

// Yield one trial at a time so the caller controls batching.
export function* sampleShots(balls, table, { count, seed, minSpeed, maxSpeed }) {
  let state = seed >>> 0;
  const uniform = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  const initial = createState(balls, table);
  for (let i = 0; i < count; i++) {
    const direction = uniform() * 360;
    const speed = minSpeed + uniform() * (maxSpeed - minSpeed);
    const tMax = shotTimeLimit(speed, table);
    const result = simulate(shoot(initial, direction * Math.PI / 180, speed), { recordEvery: 0, tMax });
    const rejected = result.events.at(-1)?.type === 'simultaneous';
    yield { direction, speed, success: isLegalSuccess(result), rejected,
      completed: !rejected && isAtRest(result.final) };
  }
}
