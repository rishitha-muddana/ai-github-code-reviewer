// The payments that bring everyone back to zero
export function settle(totals) {
  const owed = [...totals].filter(([, cents]) => cents > 0).map(([name, cents]) => ({ name, cents }));
  const owes = [...totals].filter(([, cents]) => cents < 0).map(([name, cents]) => ({ name, cents: -cents }));
  const payments = [];
  while (owed.length && owes.length) {
    const cents = Math.min(owed[0].cents, owes[0].cents);
    payments.push({ from: owes[0].name, to: owed[0].name, cents });
    owed[0].cents -= cents;
    owes[0].cents -= cents;
    if (!owed[0].cents) owed.shift();
    if (!owes[0].cents) owes.shift();
  }
  return payments;
}
