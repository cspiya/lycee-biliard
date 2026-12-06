import { TABLE, firstBoundaryDistance } from './physics.js';
import { getTableGeometry, pocketColor, pocketLinerColor, railDepth } from './table-geometry.js';
import { getTableGeometry3D } from './table-geometry3d.js';
import { mouthCrossing } from './acceptance.js';

export const ballColors = { cue: '#f7f4e9', b1: '#f8ca43', b2: '#eb514b' };

export function createTopView(canvas, { onMove, canDrag }) {
  const ctx = canvas.getContext('2d');
  let table;
  let tableGeometry;
  let railSolids;
  let frame;
  let dragged;
  let geometry;

  function draw(next = frame) {
    if (!next) return;
    frame = next;
    const selected = frame.table ?? TABLE;
    if (table !== selected) {
      table = selected;
      tableGeometry = getTableGeometry(table);
      railSolids = getTableGeometry3D(table).solids.filter(({ material }) =>
        material === 'rubber' || material === 'liner');
      const { padding } = tableGeometry;
      canvas.style.aspectRatio = `${table.L + 2 * padding} / ${table.W + 2 * padding}`;
    }
    const { L, W, R } = table;
    const { clothOutline, pocketCircles, padding } = tableGeometry;
    const outerLength = L + 2 * railDepth;
    const outerWidth = W + 2 * railDepth;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = window.devicePixelRatio || 1;
    const pixelWidth = Math.max(1, Math.round(width * dpr));
    const pixelHeight = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    // Compensate for independent integer rounding in the backing bitmap.
    ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const s = .95 * Math.min(width / (L + 2 * padding), height / (W + 2 * padding));
    const left = (width - L * s) / 2;
    const bottom = (height + W * s) / 2;
    geometry = { s, left, bottom };
    ctx.save();
    ctx.translate(left, bottom);
    ctx.scale(s, -s);
    ctx.fillStyle = '#624631';
    ctx.beginPath();
    ctx.roundRect(-railDepth, -railDepth, outerLength, outerWidth, .07);
    ctx.fill();
    const cloth = ctx.createLinearGradient(0, 0, L, W);
    cloth.addColorStop(0, '#197a58');
    cloth.addColorStop(1, '#248c65');
    polygon(clothOutline, cloth);
    for (const pocket of pocketCircles) circle(pocket, pocket.radius, pocketColor);
    for (const { outline, material } of railSolids) {
      polygon(outline, material === 'rubber' ? '#133e31' : pocketLinerColor);
    }
    if (frame.familyFan) {
      const { from, intervals } = frame.familyFan;
      const tip = angle => {
        const direction = { x: Math.cos(angle), y: Math.sin(angle) };
        const distance = Math.min(.85, firstBoundaryDistance(from, direction, table));
        return { x: from.x + distance * direction.x, y: from.y + distance * direction.y };
      };
      for (const { start, end } of intervals) {
        const left = tip(start);
        const right = tip(end);
        if (end > start) polygon([from, left, right], '#82eaff88');
        line(from, left, '#82eaff', .003);
        if (end > start) line(from, right, '#82eaff', .003);
      }
    }
    if (frame.acceptance) drawAcceptance(frame.acceptance);
    if (frame.aim) {
      const { from, to, ghost } = frame.aim;
      ctx.setLineDash([.036, .025]);
      line(from, to, '#f8ffd8', .009);
      if (ghost) circle(to, R, null, '#f8ffd8', .007);
      ctx.setLineDash([]);
    }
    if (frame.trails) drawTrails(frame.trails);
    for (const ball of frame.balls) {
      if (ball.potted || ball.out) continue;
      circle(ball, R, ballColors[ball.id]);
      circle({ x: ball.x - .008, y: ball.y + .011 }, R * .27, '#ffffff88');
      if (frame.velocityArrows && ball.speed > 0) arrow(ball, ball.vx * .14, ball.vy * .14, ballColors[ball.id]);
      if (frame.accelerationArrows && ball.acceleration > 0) arrow(ball, ball.ax * .7, ball.ay * .7, '#8de6ff');
    }
    if (frame.trails) drawMarkers(frame.trails);
    // Anchor the axes to the intersection of the two cushion lines.
    const origin = { x: 0, y: 0 };
    const axisLength = Math.max(.095, 21 / s);
    arrow(origin, axisLength, 0, '#fff');
    arrow(origin, 0, axisLength, '#fff');
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui';
    ctx.fillText('0', left - 11, bottom + 12);
    ctx.fillText('x', left + axisLength * s + 4, bottom + 4);
    ctx.fillText('y', left - 5, bottom - axisLength * s - 4);
  }

  function drawTrails({ frames, index }) {
    for (const [i, ball] of frame.balls.entries()) {
      ctx.beginPath();
      ctx.moveTo(frames[0].balls[i].x, frames[0].balls[i].y);
      for (let j = 1; j <= index; j++) {
        const point = frames[j].balls[i];
        ctx.lineTo(point.x, point.y);
        if (point.potted || point.out) break;
      }
      ctx.lineTo(ball.x, ball.y);
      ctx.strokeStyle = ballColors[ball.id] + 'a0';
      ctx.lineWidth = .006;
      ctx.stroke();
    }
  }

  function drawMarkers({ markers, time }) {
    for (const marker of markers) {
      if (marker.t > time) break;
      const color = '#13261e';
      circle(marker, .022, '#d8e9db');
      const { x, y } = marker;
      const d = .013;
      if (marker.type === 'ball') {
        line({ x: x - d, y: y - d }, { x: x + d, y: y + d }, color, .005);
        line({ x: x - d, y: y + d }, { x: x + d, y: y - d }, color, .005);
      } else if (marker.type === 'cushion') {
        ctx.strokeStyle = color;
        ctx.lineWidth = .005;
        ctx.strokeRect(x - d, y - d, 2 * d, 2 * d);
      } else {
        circle(marker, d, null, color, .005);
      }
    }
  }

  function drawAcceptance({ pocket, ball, minimum, range }) {
    const { mouth } = pocket;
    const green = '#b9ff85';
    const red = '#ffaaa7';
    line(mouth.a, mouth.b, green, .009);
    if (!ball) {
      if (minimum === null) return;
      const axis = Math.atan2(-mouth.outward.y, -mouth.outward.x);
      const spread = Math.PI / 2 - minimum;
      const tip = angle => ({ x: mouth.midpoint.x + .26 * Math.cos(angle),
        y: mouth.midpoint.y + .26 * Math.sin(angle) });
      const start = tip(axis - spread);
      const end = tip(axis + spread);
      ctx.beginPath();
      ctx.moveTo(mouth.midpoint.x, mouth.midpoint.y);
      ctx.arc(mouth.midpoint.x, mouth.midpoint.y, .26, axis - spread, axis + spread);
      ctx.closePath();
      ctx.fillStyle = '#b9ff8555';
      ctx.fill();
      line(mouth.midpoint, start, green, .006);
      line(mouth.midpoint, end, green, .006);
      return;
    }
    ctx.save();
    ctx.beginPath();
    tableGeometry.clothOutline.forEach(({ x, y }, i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.clip();
    for (const [intervals, fill] of [[range.rejected, '#ff817973'], [range.intervals, '#b9ff8580']]) {
      for (const { start, end } of intervals) {
        polygon([ball, mouthCrossing(ball, mouth, start), mouthCrossing(ball, mouth, end)], fill);
      }
    }
    for (const { start, end, direct } of range.ghostIntervals) {
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, 2 * table.R, start + Math.PI, end + Math.PI);
      ctx.lineWidth = .012;
      ctx.lineCap = 'round';
      ctx.strokeStyle = direct ? green : red;
      ctx.stroke();
    }
    ctx.restore();
  }

  function polygon([first, ...rest], fill) {
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (const { x, y } of rest) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function circle({ x, y }, radius, fill, stroke, width) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function line(from, to, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }

  function arrow(ball, dx, dy, color) {
    const angle = Math.atan2(dy, dx);
    const tip = { x: ball.x + dx, y: ball.y + dy };
    const head = Math.min(.036, Math.hypot(dx, dy) * .45);
    line(ball, tip, color, .009);
    for (const offset of [-.55, .55]) {
      const side = angle + offset;
      line(tip, { x: tip.x - head * Math.cos(side), y: tip.y - head * Math.sin(side) }, color, .009);
    }
  }

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    const { s, left, bottom } = geometry;
    return { x: (event.clientX - rect.left - left) / s, y: (bottom - event.clientY + rect.top) / s };
  }

  canvas.addEventListener('pointerdown', event => {
    if (!geometry || !canDrag() || dragged || event.button !== 0) return;
    const { x, y } = point(event);
    let hit;
    let nearest = Math.max(1.6 * table.R, 9 / geometry.s);
    for (const ball of frame.balls) {
      const distance = Math.hypot(ball.x - x, ball.y - y);
      if (ball.potted || ball.out || distance >= nearest) continue;
      hit = ball;
      nearest = distance;
    }
    if (!hit) return;
    dragged = { id: hit.id, pointer: event.pointerId, dx: hit.x - x, dy: hit.y - y };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (dragged?.pointer !== event.pointerId || !canDrag()) return;
    const { x, y } = point(event);
    onMove(dragged.id, x + dragged.dx, y + dragged.dy);
  });
  canvas.addEventListener('lostpointercapture', () => { dragged = null; });
  function watchPixelRatio() {
    const pixelRatioQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    pixelRatioQuery.addEventListener('change', () => {
      watchPixelRatio();
      draw();
    }, { once: true });
  }

  watchPixelRatio();
  new ResizeObserver(() => draw()).observe(canvas);
  return { draw };
}
