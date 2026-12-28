import { HOLD_LENGTH } from './holds.js';

// Text for the timer on the payment page
export function timeLeft(held, now) {
  const ends = held.since + HOLD_LENGTH * 60_000;
  const seconds = Math.max(0, Math.round((ends - now) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
