import { daysBetween } from './days.js';

export const FINE_PER_DAY = 25;
export const MOST = 1000;

export function fine(loan, today) {
  const late = daysBetween(today, loan.due);
  return late > 0 ? Math.min(late * FINE_PER_DAY, MOST) : 0;
}
