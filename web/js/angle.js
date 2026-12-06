export function normalizeDegrees(degrees) {
  const remainder = degrees % 360;
  return (remainder < 0 ? remainder + 360 : remainder) % 360 || 0;
}
