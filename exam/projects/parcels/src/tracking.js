export function addEvent(parcel, type, at) {
  parcel.events.push({ type, at });
}

export function status(parcel) {
  return parcel.events.at(-1)?.type ?? 'waiting';
}

// One line for the list of parcels
export function summary(parcel) {
  return `${parcel.code}: ${status(parcel)}`;
}
