import { createState, isAtRest, shoot, simulate, shotTimeLimit } from './physics.js';

import { directionBin, speedBin } from './montecarlo-charts.js';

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

// Both execution paths use the same trial stream and aggregation.
export function runMonteCarlo({ balls, table, options }, onUpdate, batchMs = 8) {
  const { count } = options;
  const trials = sampleShots(balls, table, options);
  const firstSpeedBin = speedBin(options.minSpeed, options.maxSpeed);
  const lastSpeedBin = speedBin(options.maxSpeed, options.maxSpeed);
  const speeds = Array.from({ length: lastSpeedBin - firstSpeedBin + 1 }, (_, index) =>
    ({ index: firstSpeedBin + index, shots: 0, successes: 0 }));
  const sectors = Array.from({ length: 36 }, () =>
    ({ shots: 0, successes: 0, minSpeed: null, maxSpeed: null, speedCounts: speeds.map(() => 0) }));
  const checkpoints = [];
  const stride = Math.ceil(count / 500);
  let completed = 0;
  let successes = 0;
  let lastUpdate = performance.now();
  let timer;

  function batch() {
    const deadline = performance.now() + batchMs;
    try {
      do {
        const { success, direction, speed } = trials.next().value;
        const sector = sectors[directionBin(direction)];
        const speedIndex = speedBin(speed, options.maxSpeed) - firstSpeedBin;
        const speedStats = speeds[speedIndex];
        sector.shots++;
        speedStats.shots++;
        if (success) {
          successes++;
          sector.successes++;
          sector.minSpeed = Math.min(sector.minSpeed ?? speed, speed);
          sector.maxSpeed = Math.max(sector.maxSpeed ?? speed, speed);
          sector.speedCounts[speedIndex]++;
          speedStats.successes++;
        }
        completed++;
        if (completed === 1 || completed % stride === 0 || completed === count) {
          checkpoints.push({ shots: completed, successes, frequency: successes / completed,
            bounds: wilsonInterval(successes, completed) });
        }
      } while (completed < count && performance.now() < deadline);
    } catch (error) {
      console.error(error);
      onUpdate({ type: 'error' });
      return;
    }
    if (completed === count) {
      onUpdate({ type: 'result', completed, successes, checkpoints, sectors, speeds,
        bins: sectors.map(sector => sector.successes) });
      return;
    }
    timer = setTimeout(batch, 0);
    const now = performance.now();
    if (now - lastUpdate >= 100) {
      lastUpdate = now;
      onUpdate({ type: 'progress', completed });
    }
  }

  timer = setTimeout(batch, 0);
  return () => clearTimeout(timer);
}
