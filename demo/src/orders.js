import { heldBy } from './holds.js';
import { orderTotal } from './prices.js';
import { receipt } from './receipt.js';

export function placeOrder({ holds, show, seats, types, who, now }) {
  for (const seat of seats) {
    if (heldBy(holds, seat, now) !== who) throw new Error(`Seat ${seat} isn't held for ${who}`);
  }
  const order = { who, show, seats, total: orderTotal(show, types) };
  return { order, receipt: receipt(order), gateCode: gateCode(order) };
}

// The gate opens with the lead seat, which is the first one the customer picked
export function gateCode(order) {
  return `${order.show.id}-${order.seats[0]}`;
}
