import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TABLE, createState, shoot, simulate } from '../web/js/physics.js';
import { cutAngle, ghostBall, solve } from '../web/js/solver.js';
import { shotPresets } from '../web/js/layout.js';
import { getTableGeometry, pocketOutline } from '../web/js/table-geometry.js';
import { normalizeDegrees } from '../web/js/angle.js';

const acceleration = TABLE.mu * TABLE.g;
const { clothOutline, cushionSpans } = getTableGeometry(TABLE);

test('signed angles normalize and replay the same worked example', () => {
  const { L, R } = TABLE;
  const target = TABLE.pockets[2].mouth.midpoint;
  const cornerDistance = Math.hypot(target.x - 2, target.y - 0.5);
  const cueOffset = 0.4 / Math.SQRT2;
  const state = createState([
    { id: 'cue', x: L / 2 - cueOffset, y: 0.5 + cueOffset },
    { id: 'b1', x: L / 2, y: 0.5 - 2 * R },
    { id: 'b2', x: 2 + 2 * R * (target.x - 2) / cornerDistance,
      y: 0.5 + 2 * R * (target.y - 0.5) / cornerDistance },
  ]);
  const replay = degrees => simulate(shoot(state, normalizeDegrees(degrees) * Math.PI / 180, 1.15), { recordEvery: 0.01 });
  assert.equal(normalizeDegrees(-45), 315);
  assert.equal(normalizeDegrees(315), 315);
  assert.equal(normalizeDegrees(-360), 0);
  assert.equal(normalizeDegrees(720.5), 0.5);
  const signedReplay = replay(-45);
  assert.deepEqual(signedReplay, replay(315));
  assert.deepEqual(signedReplay.events.filter(event => event.type === 'pocket').map(event => event.ids[0]), ['b1', 'b2']);
});

function near(actual, expected, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected}`);
}

function obliqueImpact(table = TABLE) {
  const state = createState([
    { id: 'cue', x: 0.4, y: 0.6 },
    { id: 'b1', x: 0.8, y: 0.63 },
    { id: 'b2', x: 2, y: 0.8 },
  ], table);
  const shot = shoot(state, 0, 2);
  const event = simulate(shot).events.find(event => event.type === 'ball');
  assert.deepEqual(event.ids, ['cue', 'b1']);
  assert.equal(state.balls[0].vx, 0);
  assert.equal(shot.balls[0].vx, 2);
  return event.data;
}

test('an oblique collision conserves vector momentum and kinetic energy', () => {
  const { before, after } = obliqueImpact();
  const momentum = (pair, axis) => TABLE.m * (pair[0][axis] + pair[1][axis]);
  const energy = pair => 0.5 * TABLE.m * (pair[0].speed ** 2 + pair[1].speed ** 2);
  near(momentum(before, 'vx'), momentum(after, 'vx'));
  near(momentum(before, 'vy'), momentum(after, 'vy'));
  near(energy(before), energy(after));
});

test('ball restitution scales relative normal speed and determines energy loss', () => {
  for (const ballRestitution of [0, 0.6]) {
    const { before, after, normal } = obliqueImpact({ ...TABLE, ballRestitution });
    const relativeNormal = ([a, b]) => (a.vx - b.vx) * normal.x + (a.vy - b.vy) * normal.y;
    const energy = ([a, b]) => TABLE.m * (a.speed ** 2 + b.speed ** 2) / 2;
    near(relativeNormal(after), -ballRestitution * relativeNormal(before));
    near(energy(before) - energy(after),
      TABLE.m * (1 - ballRestitution ** 2) * relativeNormal(before) ** 2 / 4);
    near(after[0].vx + after[1].vx, before[0].vx + before[1].vx);
    near(after[0].vy + after[1].vy, before[0].vy + before[1].vy);
  }
});

test('outgoing velocities are perpendicular after an oblique hit on a stationary ball', () => {
  const { after: [cue, object], cutAngle: angle } = obliqueImpact();
  assert.ok(cue.speed > 0 && object.speed > 0);
  near(cue.vx * object.vx + cue.vy * object.vy, 0);
  near(angle, Math.asin(0.03 / (2 * TABLE.R)));
});

test('a cushion reverses and scales only the normal component', () => {
  const state = createState([{ id: 'cue', x: 0.2, y: 0.6 }]);
  const event = simulate(shoot(state, Math.PI - 0.25, 1)).events.find(event => event.type === 'cushion');
  assert.deepEqual(event.ids, ['cue']);
  assert.equal(event.data.rail, 'left');
  near(event.data.after.vx, -TABLE.e * event.data.before.vx);
  near(event.data.after.vy, event.data.before.vy);
});

test('friction stops a ball at the analytic distance and time', () => {
  const state = createState([{ id: 'cue', x: 0.3, y: 0.6 }]);
  const speed = 0.4;
  const result = simulate(shoot(state, 0, speed), { recordEvery: 0.03 });
  near(result.final.balls[0].x, 0.3 + speed ** 2 / (2 * acceleration));
  near(result.final.t, speed / acceleration);
  assert.equal(result.final.balls[0].vx, 0);
  assert.deepEqual(result.events.map(event => event.type), ['stop']);
  near(result.frames[1].t, 0.03);
  near(result.frames.at(-1).t, result.final.t);
});

test('WPA mouths join the cushion ends and the wells lie behind their mouths', () => {
  const { L, W, R, pockets, noseHeight } = TABLE;
  near(L, 2.54);
  near(W, 1.27);
  near(2 * R, 0.05715);
  near(noseHeight, 0.635 * 0.05715);
  for (const pocket of pockets) {
    const { a, b, midpoint, width, outward } = pocket.mouth;
    const side = outward.x === 0;
    near(width, side ? 5.0625 * .0254 : 4.5625 * .0254);
    near(Math.hypot(a.x - b.x, a.y - b.y), width);
    const signed = ({ x, y }) => (x - midpoint.x) * outward.x + (y - midpoint.y) * outward.y;
    if (side) {
      near(midpoint.x, L / 2);
      near(signed(pocket), R / 2);
    } else {
      near(signed(pocket), width / 2);
    }
    for (const point of [a, b]) {
      assert.ok(cushionSpans.some(({ axis, edge, lo, hi }) => {
        const along = axis === 'x' ? point.y : point.x;
        return Math.abs(edge - point[axis]) < 1e-8 &&
          Math.min(Math.abs(along - lo), Math.abs(along - hi)) < 1e-8;
      }));
    }
    // The outlines are polygons, so checking their vertices proves that
    // the cloth and well occupy opposite sides of the mouth line.
    assert.ok(clothOutline.every(point => signed(point) <= 1e-8));
    assert.ok(pocketOutline(pocket).every(point => signed(point) >= -1e-8));
  }
});

test('a side pot occurs at the mouth line and carries away the remaining energy', () => {
  const state = createState([{ id: 'cue', x: TABLE.L / 2 + 0.03, y: 0.25 }]);
  const result = simulate(shoot(state, -Math.PI / 2, 0.4), { dt: 0.5 });
  assert.deepEqual(result.events.map(event => event.type), ['pocket']);
  assert.equal(result.events[0].pocket, 'bottom-middle');
  near(result.final.balls[0].y, 0);
  near(result.events[0].data.margin, TABLE.sideMouth / 2 - 0.03 - TABLE.R);
  near(0.5 * TABLE.m * result.events[0].data.speed ** 2 +
    TABLE.m * acceleration * 0.25, 0.5 * TABLE.m * 0.4 ** 2);
});

test('a ball aimed within a radius of a mouth endpoint hits the jaw first', () => {
  const state = createState([{ id: 'cue', x: TABLE.L / 2 + 0.05, y: 0.25 }]);
  const { events, final } = simulate(shoot(state, -Math.PI / 2, 0.4));
  assert.equal(events[0].type, 'cushion');
  assert.equal(events[0].data.rail, 'bottom');
  assert.ok(events[0].data.after.vx < 0);
  assertOnTable(final.balls[0]);
});

test('a corner pot occurs on the diagonal between two rail ends', () => {
  const state = createState([{ id: 'cue', x: 0.2, y: 0.2 }]);
  const { events, final } = simulate(shoot(state, -3 * Math.PI / 4, 0.4));
  assert.deepEqual(events.map(event => event.type), ['pocket']);
  assert.equal(events[0].pocket, 'bottom-left');
  near(final.balls[0].x, 4.5625 * .0254 / (2 * Math.SQRT2));
  near(final.balls[0].y, final.balls[0].x);
});

function assertOnTable(ball) {
  assert.equal(ball.potted, false);
  assert.equal(ball.out, false);
  assert.ok(ball.x >= 0 && ball.x <= TABLE.L);
  assert.ok(ball.y >= 0 && ball.y <= TABLE.W);
}

test('a centre already behind a corner mouth can leave through the table edge', () => {
  const state = createState([{ id: 'cue', x: 0.01, y: 0.02 }]);
  const { events, final } = simulate(shoot(state, Math.PI, 1));
  assert.deepEqual(events.map(event => event.type), ['out']);
  assert.equal(events[0].data.rail, 'left');
  assert.equal(final.balls[0].out, true);
  near(final.balls[0].x, 0);
});

test('the UI presets replay a double pot and certify the capped layout', () => {
  const { solvable, impossible } = shotPresets();
  const state = createState(solvable.balls);
  const replay = simulate(shoot(state, solvable.angle * Math.PI / 180, solvable.speed));
  assert.deepEqual(replay.final.balls.map(ball => ball.potted), [false, true, true]);
  assertOnTable(replay.final.balls[0]);
  assert.equal(solve(state).success, true);
  const certified = solve(createState(impossible.balls), { maxSpeed: impossible.maxSpeed });
  assert.equal(certified.reason, 'speed_limit');
  assert.equal(certified.stats.evaluated, 0);
});

test('two moving balls collide at finite-radius contact even with a large dt', () => {
  const state = createState([{ id: 'cue', x: 0.4, y: 0.6 }, { id: 'b1', x: 1, y: 0.62 }]);
  state.balls[0].vx = 6;
  state.balls[1].vx = -4;
  const event = simulate(state, { dt: 0.5, tMax: 0.1 }).events[0];
  assert.equal(event.type, 'ball');
  assert.equal(event.data.cutAngle, undefined);
  assert.ok(event.data.before.every(ball => ball.speed > 0));
  assert.ok(event.data.after.every(ball => ball.speed > 0));
  const [a, b] = event.data.positions;
  near(Math.hypot(a.x - b.x, a.y - b.y), 2 * TABLE.R);
  const closingDistance = 0.6 - Math.sqrt((2 * TABLE.R) ** 2 - 0.02 ** 2);
  near(10 * event.t - acceleration * event.t ** 2, closingDistance);
});

test('a hit into a ball resting against a cushion is rejected before the impulse', () => {
  const state = createState([
    { id: 'cue', x: 0.30, y: 0.50 },
    { id: 'b1', x: TABLE.R, y: 0.50 },
    { id: 'b2', x: 2, y: 0.90 },
  ]);
  const { events, final } = simulate(shoot(state, Math.PI, 1));
  assert.deepEqual(events, [{ t: final.t, type: 'simultaneous', ids: ['b1', 'cue'] }]);
  near(final.balls[0].vx, -(1 - acceleration * final.t));
  assert.equal(final.balls[1].vx, 0);
});

test('a hit that drives a ball into a touching ball is rejected before the impulse', () => {
  const state = createState([
    { id: 'cue', x: 0.30, y: 0.50 },
    { id: 'b1', x: 0.70, y: 0.50 },
    { id: 'b2', x: 0.70 + 2 * TABLE.R, y: 0.50 },
  ]);
  const { events, final } = simulate(shoot(state, 0, 1));
  assert.deepEqual(events, [{ t: final.t, type: 'simultaneous', ids: ['b1', 'b2', 'cue'] }]);
  near(final.balls[0].vx, 1 - acceleration * final.t);
  assert.equal(final.balls[1].vx, 0);
  assert.equal(final.balls[2].vx, 0);
});

test('a hit that separates a touching pair resolves normally', () => {
  const bearing = 75 * Math.PI / 180;
  const state = createState([
    { id: 'cue', x: 0.90, y: 0.50 },
    { id: 'b1', x: 0.70, y: 0.50 },
    { id: 'b2', x: 0.70 + 2 * TABLE.R * Math.cos(bearing), y: 0.50 + 2 * TABLE.R * Math.sin(bearing) },
  ]);
  const { events } = simulate(shoot(state, Math.PI, 1), { tMax: 0.2 });
  assert.equal(events[0].type, 'ball');
  assert.deepEqual(events[0].ids, ['cue', 'b1']);
  assert.ok(events[0].data.after[1].vx < 0);
  assert.ok(events.every(event => event.type !== 'simultaneous'));
});

test('simultaneous contacts stop playback identically for every ball order', () => {
  const cue = { id: 'cue', x: 0.4, y: 0.635 };
  const b1 = { id: 'b1', x: 0.8, y: 0.675 };
  for (const offset of [0, 5e-10]) {
    const b2 = { id: 'b2', x: 0.8 + offset, y: 0.595 };
    const run = balls => simulate(shoot(createState(balls), 0, 1));
    const expected = run([cue, b1, b2]);
    assert.deepEqual(expected.events, [{ t: expected.final.t, type: 'simultaneous', ids: ['b1', 'b2', 'cue'] }]);
    near(expected.final.t, 0.369211, 1e-6);
    assert.equal(expected.frames.at(-1).t, expected.final.t);
    near(expected.final.balls[0].vx, 1 - acceleration * expected.final.t);
    assert.equal(expected.final.balls[0].vy, 0);
    const byId = balls => Object.fromEntries(balls.map(ball => [ball.id, ball]));
    for (const order of [[cue, b2, b1], [b1, cue, b2], [b1, b2, cue], [b2, cue, b1], [b2, b1, cue]]) {
      const result = run(order);
      assert.deepEqual(result.events, expected.events);
      assert.deepEqual(byId(result.final.balls), byId(expected.final.balls));
      assert.deepEqual(result.frames.map(frame => [frame.t, byId(frame.balls)]),
        expected.frames.map(frame => [frame.t, byId(frame.balls)]));
    }
  }
});

test('a ball and left cushion impact on the cue stop playback before either impulse', () => {
  const { R } = TABLE;
  const angle = 3 * Math.PI / 4;
  // Zero is the reviewer's layout. The offsets exercise both event orders.
  for (const offset of [0, -2e-10, 2e-10]) {
    const state = createState([
      { id: 'cue', x: R + 0.1, y: 0.4 },
      { id: 'b1', x: R + 0.02, y: 0.5 + Math.sqrt((2 * R) ** 2 - 0.02 ** 2) + offset },
      { id: 'b2', x: 2, y: 0.5 },
    ]);
    const { events, final, frames } = simulate(shoot(state, angle, 1));
    assert.deepEqual(events, [{ t: final.t, type: 'simultaneous', ids: ['b1', 'cue'] }]);
    near(final.t, 0.142924299);
    assert.equal(frames.at(-1).t, final.t);
    const [cue, b1] = final.balls;
    near(cue.x, R);
    near(cue.y, 0.5);
    near(cue.vx, (1 - acceleration * final.t) * Math.cos(angle));
    near(cue.vy, (1 - acceleration * final.t) * Math.sin(angle));
    assert.equal(b1.vx, 0);
    assert.equal(b1.vy, 0);
  }
});

test('a collision tied with pocket capture leaves both balls active', () => {
  const x = TABLE.L / 2;
  const balls = [
    { id: 'cue', x: x + 0.1, y: 0.1 },
    { id: 'b1', x: x - Math.sqrt((2 * TABLE.R) ** 2 - 0.02 ** 2), y: 0.02 },
  ];
  const { events, final } = simulate(shoot(createState(balls), -3 * Math.PI / 4, 1));
  assert.deepEqual(events, [{ t: final.t, type: 'simultaneous', ids: ['b1', 'cue'] }]);
  assert.ok(final.balls.every(ball => !ball.potted && !ball.out));
});

test('simultaneous cushion contacts on different balls resolve independently', () => {
  const state = createState([
    { id: 'cue', x: TABLE.R + 0.1, y: 0.4 },
    { id: 'b1', x: TABLE.R + 0.1, y: 0.8 },
  ]);
  for (const ball of state.balls) ball.vx = -1;
  const { events } = simulate(state, { tMax: 0.2 });
  assert.deepEqual(events.map(({ type, ids }) => [type, ids]),
    [['cushion', ['cue']], ['cushion', ['b1']]]);
  assert.equal(events[0].t, events[1].t);
});

test('the solver skips candidates with simultaneous contacts', () => {
  const dx = 0.4;
  const diameter = 2 * TABLE.R;
  // Set the aim-window half-width to twice the bearing to either object,
  // so a four-division search samples the horizontal shot.
  const dy = dx * diameter / Math.sqrt(4 * dx ** 2 - diameter ** 2);
  const state = createState([
    { id: 'cue', x: 0.4, y: 0.635 },
    { id: 'b1', x: 0.8, y: 0.635 + dy },
    { id: 'b2', x: 0.8, y: 0.635 - dy },
  ]);
  const solution = solve(state, { angleStep: Math.atan2(dy, dx) + 1e-9 });
  assert.ok(solution.stats.simultaneous > 0);
  assert.ok(solution.candidates.every(candidate => candidate.events.at(-1)?.type !== 'simultaneous'));
});

function doublePotLayout() {
  const b2 = { id: 'b2', x: 2, y: 0.32 };
  const secondGhost = ghostBall(b2, TABLE.pockets[2]);
  return createState([
    { id: 'cue', x: 0.95, y: secondGhost.y - 0.32 },
    { id: 'b1', x: 1.27, y: secondGhost.y + 2 * TABLE.R },
    b2,
  ]);
}

test('the solver finds a verified two-pocket shot', () => {
  const state = doublePotLayout();
  const [cue, b1] = state.balls;
  near(cutAngle(cue, b1, TABLE.pockets[4]), Math.PI / 4);
  const solution = solve(state);
  assert.equal(solution.success, true);
  assert.equal(solution.reason, null);
  assert.ok(solution.best.speed <= 6);
  const replay = simulate(shoot(state, solution.best.angle, solution.best.speed));
  assert.equal(replay.events[0].type, 'ball');
  assert.ok(replay.events[0].ids.includes('cue'));
  assert.deepEqual(replay.final.balls.map(ball => ball.potted), [false, true, true]);
  assertOnTable(replay.final.balls[0]);
  assert.ok(replay.final.balls.every(ball => ball.vx === 0 && ball.vy === 0));
});

test('a time-limited double pot can still scratch on full replay', () => {
  const { R, W, pockets } = TABLE;
  const corner = pockets[2].mouth.midpoint;
  const y = W / 2;
  const x = corner.x - (y - corner.y);
  const state = createState([
    { id: 'cue', x: 1.27 - 0.4 / Math.SQRT2, y: y + 0.4 / Math.SQRT2 },
    { id: 'b1', x: 1.27, y: y - 2 * R },
    { id: 'b2', x: x + Math.SQRT2 * R, y: y - Math.SQRT2 * R },
  ]);
  const shot = shoot(state, -Math.PI / 4, 2);
  const full = simulate(shot);
  const pots = full.events.filter(event => event.type === 'pocket');
  assert.deepEqual(pots.map(event => event.ids[0]), ['b1', 'b2', 'cue']);
  assert.equal(pots[2].pocket, 'top-right');
  const tMax = (pots[1].t + pots[2].t) / 2;
  const capped = simulate(shot, { tMax });
  assert.deepEqual(capped.final.balls.map(ball => ball.potted), [false, true, true]);
  assertOnTable(capped.final.balls[0]);
  assert.ok(Math.hypot(capped.final.balls[0].vx, capped.final.balls[0].vy) > 0);
  const solution = solve(state, { tMax });
  assert.ok(solution.candidates.every(candidate => {
    const replay = simulate(shoot(state, candidate.angle, candidate.speed), { tMax });
    return replay.final.balls.every(ball => ball.vx === 0 && ball.vy === 0);
  }));
});

test('the solver finds a top-cushion-first route on the reviewer layout', () => {
  const cornerDistance = Math.hypot(0.54, 0.5);
  const state = createState([
    { id: 'cue', x: 0.39478205367551006, y: 1.0927661707505667 },
    { id: 'b1', x: 1.27, y: 0.5 - 2 * TABLE.R },
    { id: 'b2', x: 2 + 2 * TABLE.R * 0.54 / cornerDistance, y: 0.5 - TABLE.R / cornerDistance },
  ]);
  const speed = 1.3227685283110455;
  const referenceAngle = 48.012787504183336 * Math.PI / 180;
  const solution = solve(state, { maxSpeed: speed, speedStep: 1 });
  assert.equal(solution.success, true);
  const bank = solution.candidates.find(candidate => candidate.events[0].data?.rail === 'top');
  assert.ok(bank);
  for (const shot of [shoot(state, referenceAngle, speed), shoot(state, bank.angle, bank.speed)]) {
    const { events, final } = simulate(shot);
    assert.equal(events[0].type, 'cushion');
    assert.equal(events[0].data.rail, 'top');
    assert.deepEqual(events.find(event => event.type === 'ball').ids, ['cue', 'b1']);
    assert.deepEqual(events.filter(event => event.type === 'pocket').map(event => event.ids[0]), ['b1', 'b2']);
    assertOnTable(final.balls[0]);
  }
});

test('an inconclusive search does not diagnose a rail-touching object as frozen', () => {
  const state = createState([
    { id: 'cue', x: 0.30, y: TABLE.W / 2 },
    { id: 'b1', x: TABLE.L / 2, y: TABLE.R },
    { id: 'b2', x: TABLE.L - 0.30, y: TABLE.W / 2 },
  ]);
  const solution = solve(state, { tMax: 0.01 });
  assert.ok(solution.stats.evaluated > 0);
  assert.equal(solution.reason, 'not_found');
});

test('the solver diagnoses an impossible shot under a speed cap', () => {
  const state = createState([
    { id: 'cue', x: 0.30, y: TABLE.W / 2 },
    { id: 'b1', x: TABLE.L / 2, y: TABLE.W / 2 },
    { id: 'b2', x: TABLE.L - 0.30, y: TABLE.W / 2 },
  ]);
  const solution = solve(state, { maxSpeed: 0.75 });
  assert.equal(solution.success, false);
  assert.equal(solution.best, null);
  assert.equal(solution.reason, 'speed_limit');
  assert.equal(solution.stats.evaluated, 0);
});
