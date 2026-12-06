export const pocketDropDuration = .32;

export function pocketDropPosition(from, well, progress, radius) {
  const approach = Math.min(1, progress / .35);
  const descent = Math.max(0, (progress - .35) / .65);
  return {
    x: from.x + (well.x - from.x) * approach,
    y: from.y + (well.y - from.y) * approach,
    height: radius + (well.floor - 2 * radius) * descent ** 2,
  };
}
