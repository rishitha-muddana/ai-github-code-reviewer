// How long a seat stays held, in minutes
export const HOLD_LENGTH = 5;

export function hold(holds, seat, who, now) {
  if (isHeld(holds, seat, now)) return false;
  holds.set(seat, { who, since: now });
  return true;
}

export function isHeld(holds, seat, now) {
  const held = holds.get(seat);
  return Boolean(held) && now - held.since < HOLD_LENGTH * 60_000;
}

export function heldBy(holds, seat, now) {
  return isHeld(holds, seat, now) ? holds.get(seat).who : null;
}
