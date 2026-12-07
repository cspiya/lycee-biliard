import { TABLE } from './tables.js';

const behind = .35;
const height = .15;
const ahead = .42;
const damping = 20;

function poseAt(anchor, heading, table) {
  const scale = table.L / TABLE.L;
  const [x, z] = anchor;
  const dx = Math.cos(heading);
  const dz = -Math.sin(heading);
  return {
    anchor,
    heading,
    position: [x - behind * scale * dx, height * scale, z - behind * scale * dz],
    target: [x + ahead * scale * dx, table.R, z + ahead * scale * dz],
  };
}

export function followCameraPose(ball, { vx, vy }, aimAngle, table) {
  const anchor = [ball.x - table.L / 2, table.W / 2 - ball.y];
  const heading = vx || vy ? Math.atan2(vy, vx) : aimAngle;
  return poseAt(anchor, heading, table);
}

export function dampFollowPose(current, goal, seconds, table) {
  const blend = -Math.expm1(-damping * seconds);
  const close = delta => Math.abs(delta) < .0001;
  const damp = (from, to) => from.map((value, index) =>
    close(to[index] - value) ? to[index] : value + (to[index] - value) * blend);

  if (current.anchor && goal.anchor) {
    const anchor = damp(current.anchor, goal.anchor);
    const turn = goal.heading - current.heading;
    const shortestTurn = Math.atan2(Math.sin(turn), Math.cos(turn));
    if (close(shortestTurn) && anchor.every((value, index) => value === goal.anchor[index])) return goal;
    const heading = close(shortestTurn) ? goal.heading : current.heading + shortestTurn * blend;
    return poseAt(anchor, heading, table);
  }

  const position = damp(current.position, goal.position);
  const target = damp(current.target, goal.target);
  if (position.every((value, index) => value === goal.position[index]) &&
      target.every((value, index) => value === goal.target[index])) return goal;
  return { position, target };
}
