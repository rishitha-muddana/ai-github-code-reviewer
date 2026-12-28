const REPLACE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

export function escapeHtml(text) {
  return String(text).replace(/[&<>"]/g, (letter) => REPLACE[letter]);
}

// Every label goes through here before it reaches a browser or a printer
export function labelPage(label) {
  const lines = label.lines.map((line) => `<p>${escapeHtml(line)}</p>`).join('');
  return `<section><h1>${escapeHtml(label.code)}</h1>${lines}</section>`;
}
