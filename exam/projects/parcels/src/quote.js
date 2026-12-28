import { chargeableGrams } from './weight.js';

export const BASE = 500;
export const PER_KG = 120;

export function quote(box) {
  const kilos = Math.ceil(chargeableGrams(box) / 1000);
  return BASE + kilos * PER_KG;
}
