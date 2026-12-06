export function frameIndex(frames, time) {
  let lo = 0;
  let hi = frames.length;
  while (lo + 1 < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (frames[mid].t <= time) lo = mid;
    else hi = mid;
  }
  return lo;
}

export function kinematics(ball, deceleration, elapsed = 0) {
  const { vx = 0, vy = 0 } = ball;
  const initialSpeed = Math.hypot(vx, vy);
  const stop = initialSpeed / deceleration;
  const duration = Math.min(elapsed, stop);
  const speed = elapsed >= stop ? 0 : initialSpeed - deceleration * elapsed;
  const ux = initialSpeed ? vx / initialSpeed : 0;
  const uy = initialSpeed ? vy / initialSpeed : 0;
  const distance = (initialSpeed + speed) * duration / 2;
  const acceleration = speed > 0 ? deceleration : 0;
  return { ...ball, x: ball.x + ux * distance, y: ball.y + uy * distance,
    vx: speed * ux, vy: speed * uy, speed, ax: -acceleration * ux, ay: -acceleration * uy, acceleration };
}

export function replayAt(frames, time, deceleration) {
  const index = frameIndex(frames, time);
  const frame = frames[index];
  return { index, balls: frame.balls.map(ball => kinematics(ball, deceleration, time - frame.t)) };
}
