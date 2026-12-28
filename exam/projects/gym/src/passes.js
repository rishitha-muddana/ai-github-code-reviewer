export function visitsLeft(member) {
  return member.pass.visits - member.pass.used;
}

export function useVisit(member) {
  if (visitsLeft(member) < 1) throw new Error(`${member.name} has no visits left`);
  member.pass.used += 1;
}

export function giveBackVisit(member) {
  member.pass.used -= 1;
}
