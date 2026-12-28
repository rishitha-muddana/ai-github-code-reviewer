const DAY = 86_400_000;

// Classes can be booked up to 6 days ahead
export function canBookOn(classDate, today) {
  const ahead = (Date.parse(classDate) - Date.parse(today)) / DAY;
  return ahead >= 0 && ahead < 7;
}
