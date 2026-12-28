import { addDays } from './days.js';

export const LOAN_DAYS = 21;

export function lend(library, bookId, reader, today) {
  const loan = { bookId, reader, due: addDays(today, LOAN_DAYS), renewed: 0 };
  library.loans.push(loan);
  return loan;
}

export function renew(loan) {
  if (loan.renewed >= 2) throw new Error('This loan has been renewed twice already');
  loan.due = addDays(loan.due, LOAN_DAYS);
  loan.renewed += 1;
  return loan;
}
