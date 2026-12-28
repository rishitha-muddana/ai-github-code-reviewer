const DAY = 86_400_000;

export function addDays(date, count) {
  return new Date(Date.parse(date) + count * DAY).toISOString().slice(0, 10);
}

// How many days `a` is after `b`
export function daysBetween(a, b) {
  return Math.round((Date.parse(a) - Date.parse(b)) / DAY);
}
