// Big light boxes are charged by size: 1 kg for every 5,000 cubic cm
export function chargeableGrams({ grams, length, width, height }) {
  const bySize = (length * width * height) / 5000 * 1000;
  return Math.max(grams, Math.round(bySize));
}
