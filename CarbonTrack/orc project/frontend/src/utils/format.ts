export function formatCO2e(value: number | null | undefined, digits = 2): string {
  if (value == null || !Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 10 ** digits) / 10 ** digits;
  return rounded.toFixed(digits);
}
