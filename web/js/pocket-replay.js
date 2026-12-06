const pocketDropDuration = .32;
const pocketRestDuration = .06;

export function pocketDropPosition(from, well, progress, radius) {
  const approach = Math.min(1, progress / .35);
  const descent = Math.max(0, (progress - .35) / .65);
  return {
    x: from.x + (well.x - from.x) * approach,
    y: from.y + (well.y - from.y) * approach,
    height: radius + well.floor * descent ** 2,
  };
}

// Briefly show the ball supported by the floor, then clear the well.
// Visibility depends only on replay time, so seeking restores the drop.
export function visiblePocketDrop(drop, well, time, radius) {
  const landing = drop.t + drop.duration;
  if (time < drop.t || time >= drop.removeAt) return;
  const progress = time >= landing ? 1 : (time - drop.t) / drop.duration;
  return pocketDropPosition(drop, well, progress, radius);
}

export function schedulePocketDrops({ events, final }) {
  const drops = new Map();
  const previousDrops = new Map();
  let end = final.t;
  for (const { ids: [id], pocket, t } of events.filter(event => event.type === 'pocket')) {
    const { x, y } = final.balls.find(ball => ball.id === id);
    const previous = previousDrops.get(pocket);
    if (previous) {
      previous.duration = Math.min(previous.duration, t - previous.t);
      previous.removeAt = Math.min(previous.removeAt, t);
    }
    const drop = { t, pocket, duration: pocketDropDuration, removeAt: t + pocketDropDuration + pocketRestDuration, x, y };
    drops.set(id, drop);
    previousDrops.set(pocket, drop);
    end = Math.max(end, drop.removeAt);
  }
  return { drops, end };
}
