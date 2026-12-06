export function convergenceScale(checkpoints) {
  const last = checkpoints.at(-1).shots;
  const cutoff = Math.min(last, Math.max(100, Math.ceil(last * .01)));
  const peak = checkpoints.reduce((maximum, point) =>
    point.shots >= cutoff ? Math.max(maximum, point.bounds[1]) : maximum, 0);
  const target = Math.min(1, peak * 1.1);
  const roughStep = target / 4;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const step = [1, 2, 2.5, 5, 10].find(value => value * magnitude >= roughStep) * magnitude;
  const maximum = Math.min(1, Math.ceil(target / step) * step);
  const ticks = Array.from({ length: Math.ceil(maximum / step) }, (_, index) => index * step);
  return { maximum, ticks: [...ticks, maximum] };
}

export function directionBin(degrees) {
  return Math.floor(((degrees % 360 + 360) % 360) / 10);
}

export const speedBinWidth = .5;

export function speedBin(speed, maxSpeed) {
  return Math.min(Math.floor(speed / speedBinWidth), Math.ceil(maxSpeed / speedBinWidth) - 1);
}
