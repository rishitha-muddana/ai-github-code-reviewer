import { giveBackVisit } from './passes.js';

export function cancel(gymClass, member) {
  const place = gymClass.people.indexOf(member);
  if (place === -1) return false;
  gymClass.people.splice(place, 1);
  giveBackVisit(member);
  return true;
}
