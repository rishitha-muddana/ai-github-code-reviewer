export const PRICES = { adult: 1400, child: 900, senior: 1000 };
export const MATINEE_DISCOUNT = 300;
export const BOOKING_FEE = 150;

export function isMatinee(show) {
  return Number(show.starts.slice(0, 2)) < 17;
}

export function ticketPrice(show, type) {
  return PRICES[type] - (isMatinee(show) ? MATINEE_DISCOUNT : 0);
}

export function orderTotal(show, types) {
  return types.reduce((sum, type) => sum + ticketPrice(show, type) + BOOKING_FEE, 0);
}
