const entranceDepth = 1.25;
const slotSpacing = 2.15;
const capacity = 3; // The cue ball and both object balls can all be potted.

export const pocketDropDuration = .32;

function alongPocket({ midpoint, outward }, distance) {
  return { x: midpoint.x + outward.x * distance, y: midpoint.y + outward.y * distance };
}

export function pocketRestingSlots(mouth, radius) {
  // Fill from the back so each later ball stops before the occupied slots.
  return Array.from({ length: capacity }, (_, arrival) =>
    alongPocket(mouth, radius * (entranceDepth + (capacity - 1 - arrival) * slotSpacing)));
}

export function pocketDropPosition(from, slots, arrival, progress, radius, floor) {
  const entrance = slots.at(-1);
  const rest = slots[arrival];
  const approach = Math.min(1, progress / .35);
  const descent = Math.max(0, (progress - .35) / .65);
  return {
    x: from.x + (entrance.x - from.x) * approach + (rest.x - entrance.x) * descent,
    y: from.y + (entrance.y - from.y) * approach + (rest.y - entrance.y) * descent,
    height: radius + floor * descent ** 2,
  };
}
