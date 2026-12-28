import { escapeHtml } from './print.js';

export function label(parcel) {
  return {
    code: parcel.code,
    lines: [parcel.name, parcel.street, parcel.city].map(escapeHtml),
  };
}
