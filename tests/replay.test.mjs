import assert from 'node:assert/strict';
import test from 'node:test';
import { TABLE, createState, simulate } from '../web/js/physics.js';
import { kinematics, replayAt } from '../web/js/replay.js';
import { shotPresets } from '../web/js/layout.js';
import { minimumLaunchSpeed, solve } from '../web/js/solver.js';

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
}

test('rolling acceleration is opposite velocity and falls to zero at rest', () => {
  const deceleration = .035 * TABLE.g;
  const start = { x: 1, y: 1, vx: -.3, vy: .4 };
  const ball = kinematics(start, deceleration, .1);
  near(ball.ax, .6 * deceleration);
  near(ball.ay, -.8 * deceleration);
  near(ball.acceleration, deceleration);
  near(ball.speed, .5 - .1 * deceleration);
  near(ball.x, 1 - .6 * (.5 * .1 - deceleration * .1 ** 2 / 2));
  const stopped = kinematics(start, deceleration, 10);
  near(stopped.speed, 0);
  near(stopped.acceleration, 0);
  near(kinematics({ x: 1, y: 1 }, deceleration).acceleration, 0);
});

test('simulation preserves pre- and post-impact speeds while replay uses the configured friction and rebound', () => {
  for (const [mu, e] of [[.005, .5], [.05, 1]]) {
    const table = { ...TABLE, mu, e };
    const state = createState([{ id: 'cue', x: .4, y: .25 }], table);
    Object.assign(state.balls[0], { vx: -1, vy: .1 });
    const deceleration = mu * table.g;
    const { frames, events } = simulate(state, { recordEvery: .1, captureTransitions: true, tMax: .6 });
    const { t, data } = events.find(event => event.type === 'cushion');
    const atImpact = frames.filter(frame => frame.t === t);
    assert.equal(atImpact.length, 2);
    near(atImpact[0].balls[0].vx, data.before.vx);
    near(atImpact[1].balls[0].vx, -e * data.before.vx);
    near(atImpact[1].balls[0].vy, data.before.vy);
    near(data.after.vx ** 2 / data.before.vx ** 2, e ** 2);
    near(replayAt(frames, t, deceleration).balls[0].vx, data.after.vx);
    near(replayAt(frames, t - .001, deceleration).balls[0].speed, data.before.speed + .001 * deceleration);
    near(replayAt(frames, t + .001, deceleration).balls[0].speed, data.after.speed - .001 * deceleration);
  }
});

test('solver uses configured friction for certification and configured restitution for bank shots', () => {
  const balls = [
    { id: 'cue', x: .30, y: TABLE.W / 2 },
    { id: 'b1', x: TABLE.L / 2, y: TABLE.W / 2 },
    { id: 'b2', x: TABLE.L - .30, y: TABLE.W / 2 },
  ];
  const maxSpeed = .75;
  const low = { ...TABLE, mu: .005, e: .8 };
  const high = { ...TABLE, mu: .05, e: .8 };
  const bound = table => minimumLaunchSpeed(balls[0], balls.slice(1), table);
  near(bound(high) / bound(low), Math.sqrt(10));
  near(bound({ ...high, e: 1 }), bound(high));
  assert.equal(solve(createState(balls, high), { maxSpeed }).reason, 'speed_limit');
  assert.notEqual(solve(createState(balls, low), { maxSpeed, angleStep: .06 }).reason, 'speed_limit');

  const table = { ...TABLE, mu: .012, e: .85 };
  const layout = shotPresets(table).solvable.balls;
  const result = solve(createState(layout, table), { maxSpeed: 5, angleStep: .02 });
  assert.equal(result.success, true);
  const bank = result.families.flatMap(family => family.representative.events)
    .find(event => event.type === 'cushion');
  assert.ok(bank);
  const axis = ['left', 'right'].includes(bank.data.rail) ? 'vx' : 'vy';
  near(bank.data.after[axis], -table.e * bank.data.before[axis]);
});
