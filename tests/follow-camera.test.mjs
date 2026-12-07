import assert from 'node:assert/strict';
import test from 'node:test';
import { dampFollowPose, followCameraPose } from '../web/js/follow-camera.js';
import { TABLE } from '../web/js/tables.js';

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `Expected ${expected}, got ${actual}`);
}

test('follow camera sits behind the cue ball and looks along its velocity', () => {
  const ball = { x: TABLE.L / 2, y: TABLE.W / 2 };
  const { position, target } = followCameraPose(ball, { vx: 3, vy: 4 }, Math.PI, TABLE);
  near(position[0], -.35 * .6);
  near(position[1], .15);
  near(position[2], .35 * .8);
  near(target[0], .42 * .6);
  near(target[2], -.42 * .8);
});

test('follow camera uses the aim at rest and scales offsets to the table', () => {
  const table = { ...TABLE, L: TABLE.L / 2, W: TABLE.W / 2 };
  const ball = { x: table.L / 2, y: table.W / 2 };
  const { position, target } = followCameraPose(ball, { vx: 0, vy: 0 }, Math.PI / 2, table);
  near(position[0], 0);
  near(position[1], .075);
  near(position[2], .175);
  near(target[0], 0);
  near(target[2], -.21);
});

test('damping eases into a reversal and converges to the new pose', () => {
  const ball = { x: TABLE.L / 2, y: TABLE.W / 2 };
  const initial = followCameraPose(ball, { vx: 1, vy: 0 }, 0, TABLE);
  const goal = followCameraPose(ball, { vx: -1, vy: 0 }, 0, TABLE);
  let pose = dampFollowPose(initial, goal, 1 / 60, TABLE);
  assert.ok(pose.position[0] > initial.position[0] && pose.position[0] < goal.position[0]);
  assert.ok(pose.target[0] < initial.target[0] && pose.target[0] > goal.target[0]);
  near(Math.hypot(pose.position[0], pose.position[2]), .35);
  for (let frame = 0; frame < 60; frame++) pose = dampFollowPose(pose, goal, 1 / 60, TABLE);
  assert.deepEqual(pose, goal);
});

test('damping keeps the camera stationary while it turns into a pocket', () => {
  const current = followCameraPose({ x: TABLE.L / 2, y: 0 }, { vx: 0, vy: -1 }, 0, TABLE);
  const goal = { position: current.position, target: [0, -.09, TABLE.W / 2] };
  let pose = dampFollowPose(current, goal, 1 / 60, TABLE);
  assert.deepEqual(pose.position, current.position);
  assert.notDeepEqual(pose.target, goal.target);
  for (let frame = 0; frame < 60; frame++) pose = dampFollowPose(pose, goal, 1 / 60, TABLE);
  assert.deepEqual(pose, goal);
});
