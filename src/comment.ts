import { MARK, remember } from './memory.ts';
import { REASONS, type Answer, type Remembered } from './types.ts';

export type Shown = {
  repo: string;
  // Where the project is in the repository
  folder: string;
  head: string;
  changed: number;
  findings: Remembered[];
  answer: Answer | null;
  // Why there was no AI review this time, if there wasn't one
  note?: string;
};

// An AI wrote this text after reading a stranger's code. It can't ping people, load pictures or hide things.
export function plain(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('@', '&#64;').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\//g, '');
}

export function fence(code: string, language = ''): string {
  const longest = Math.max(2, ...[...code.matchAll(/`+/g)].map((match) => match[0].length));
  const ticks = '`'.repeat(longest + 1);
  return `${ticks}${language}\n${code.replace(/\s+$/, '')}\n${ticks}`;
}

const more = (title: string, body: string) => `<details><summary>${title}</summary>\n\n${body}\n\n</details>`;
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const language = (file: string) => file.split('.').pop()?.replace(/[^\w]/g, '') ?? '';

function fixText(finding: Remembered): string {
  return finding.fix.map((edit) => {
    const lines = (text: string, sign: string) => text ? text.replace(/\n$/, '').split('\n').map((line) => `${sign} ${line}`) : [];
    return `\`${edit.file.replaceAll('`', '')}\`\n\n${fence([...lines(edit.find, '-'), ...lines(edit.replace, '+')].join('\n'), 'diff')}`;
  }).join('\n\n');
}

function place(finding: Remembered, shown: Shown): string {
  const file = finding.file.replaceAll('`', '');
  const path = [...shown.folder.split('/'), ...file.split('/')].filter((part) => part && part !== '.').map(encodeURIComponent).join('/');
  const link = `https://github.com/${shown.repo}/blob/${shown.head}/${path}#L${finding.line}`;
  return `[\`${file}\` line ${finding.line}](${link})`;
}

function section(finding: Remembered, shown: Shown, number: number, details: boolean): string {
  const intro = [`#### ${number}. ${plain(finding.title)}`, `${place(finding, shown)}. ${plain(finding.why)}`];
  return !details ? intro.join('\n\n') : [
    ...intro,
    more('The test that fails', [
      finding.test ? fence(finding.test.code, language(finding.test.file)) : '',
      finding.output ? `What it printed:\n\n${fence(finding.output, 'text')}` : '',
    ].filter(Boolean).join('\n\n')),
    more('A fix that makes it pass', fixText(finding)),
  ].join('\n\n');
}

function headline(open: number, unproven: number, fixed: number, looked: boolean): string {
  if (open) return `**${count(open, 'bug')}, ${open === 1 ? '' : 'each '}with a test that fails on this pull request.**`;
  if (fixed && !unproven) return `**${fixed === 1 ? 'The bug is' : `All ${fixed} bugs are`} fixed.**`;
  if (!looked) return '**No open bugs from earlier reviews.**';
  return unproven ? '**No proven bugs.**' : '**No bugs found.**';
}

// GitHub allows 65,536 characters. What the tests printed goes first, then the tests and fixes. The memory has
// to stay whole, or the next review forgets every bug.
const ROOM = 65_000;
export function writeComment(shown: Shown): string {
  const lighter = { ...shown, findings: shown.findings.map((one) => ({ ...one, output: '' })) };
  for (const [what, details] of [[shown, true], [lighter, true], [lighter, false]] as const) {
    const whole = `${write(what, details)}\n\n${remember(what.findings)}`;
    if (whole.length <= ROOM) return whole;
  }
  let kept = lighter.findings.filter((one) => one.reason === 'proven');
  while (kept.length && remember(kept).length > ROOM - 5000) kept = kept.slice(0, -1);
  const memory = remember(kept);
  return `${write(lighter, false).slice(0, ROOM - memory.length - 2)}\n\n${memory}`;
}

function write(shown: Shown, details: boolean): string {
  const open = shown.findings.filter((one) => one.reason === 'proven' && !one.fixedIn);
  const fixed = shown.findings.filter((one) => one.fixedIn);
  const unproven = shown.findings.filter((one) => one.reason !== 'proven');
  const notRead = shown.answer?.notRead ?? [];
  return [
    MARK,
    '### Code review',
    headline(open.length, unproven.length, fixed.length, Boolean(shown.answer)),
    ...open.map((one, i) => section(one, shown, i + 1, details)),
    open.length && !details ? 'This review is too long for one comment, so the tests and fixes are left out.' : '',
    fixed.length ? `#### Fixed\n\n${fixed.map((one) => `- ~~${plain(one.title)}~~ The test passes since ${one.fixedIn!.slice(0, 7)}.`).join('\n')}` : '',
    unproven.length ? `#### Not proven\n\nThe AI suspects these, but nothing has proven them. They may be wrong.\n\n${unproven
      .map((one) => `- ${plain(one.title)} (${place(one, shown)}). ${plain(one.why)}\n  *${REASONS[one.reason]}*`).join('\n')}` : '',
    notRead.length ? `**Not reviewed:** ${notRead.slice(0, 20).map((file) => `\`${file.replaceAll('`', '')}\``).join(', ')}${notRead.length > 20 ? ` and ${notRead.length - 20} more` : ''}. The AI didn't open ${notRead.length === 1 ? 'it' : 'them'}.` : '',
    shown.note ?? '',
    '---',
    [
      `Checked ${shown.head.slice(0, 7)}, ${count(shown.changed, 'changed file')}`,
      shown.answer ? `AI: ${plain(shown.answer.model)}${shown.answer.saved ? ` (${plain(shown.answer.saved)})` : ''}` : '',
      'Comment `/review` to run it again',
    ].filter(Boolean).join(' · '),
  ].filter(Boolean).join('\n\n');
}
