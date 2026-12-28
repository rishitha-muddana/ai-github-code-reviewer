import { useVisit } from './passes.js';

export function book(gymClass, member) {
  if (gymClass.people.includes(member)) return 'booked';
  if (gymClass.people.length >= gymClass.places) {
    gymClass.waiting.push(member);
    return 'waiting';
  }
  useVisit(member);
  gymClass.people.push(member);
  return 'booked';
}
