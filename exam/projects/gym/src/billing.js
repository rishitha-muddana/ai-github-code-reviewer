export const PLANS = { basic: 3000, plus: 4500 };

export function monthlyPrice(member) {
  return PLANS[member.plan];
}
