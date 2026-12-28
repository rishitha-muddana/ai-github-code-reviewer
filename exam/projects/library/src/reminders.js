import { daysBetween } from './days.js';

// Loans that are due today or in the next two days
export function dueSoon(library, today) {
  const soon = [];
  for (const loan of library.loans) {
    if (!loan.due) continue;
    const left = daysBetween(loan.due, today);
    if (left >= 0 && left <= 2) soon.push(loan);
  }
  return soon;
}

export function reminderText(loan) {
  return `Your book is due on ${loan.due}.`;
}
