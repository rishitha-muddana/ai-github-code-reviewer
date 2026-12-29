// Turns the saved exam results into the data the page shows. The page has no numbers of its own.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { allFiles } from '../src/look.ts';
import { build, EXAM, ids } from '../exam/build.ts';

const read = (file: string) => JSON.parse(readFileSync(join(EXAM, '..', file), 'utf8'));
const { summary, changes } = read('results/exam.json');
const real = read('results/real.json');
const mine = read('results/mine.json');

const shown = ids.map((id, i) => {
  const root = build(id);
  const one = changes[i];
  const code: Record<string, string> = {};
  for (const file of allFiles(root)) if (file.endsWith('.js') || file.endsWith('.csv')) code[file] = readFileSync(join(root, file), 'utf8');
  const [finding, ...more] = one.now.findings;
  return {
    id,
    project: one.project, title: one.title, description: one.description,
    bug: one.key.bug, where: one.key.where ?? '', answer: one.key.what ?? one.key.why,
    patch: readFileSync(join(EXAM, 'changes', `${id}.patch`), 'utf8'),
    january: { review: one.january.review, found: one.january.found, falseAlarms: one.january.falseAlarms ?? [] },
    finding: finding ? { title: finding.title, file: finding.file, line: finding.line, why: finding.why, test: finding.test, fix: finding.fix, output: finding.output } : null,
    more: more.map(({ title, why }: { title: string; why: string }) => ({ title, why })),
    // One test sets a time zone, which only works in Node
    needsNode: Boolean(one.key.needsNode) || /process\.env/.test(finding?.test.code ?? ''),
    code,
  };
});
writeFileSync(join(import.meta.dirname, 'src/data.json'), JSON.stringify({ mine, summary, real, changes: shown }));
console.log(`${shown.length} changes, ${mine.length} apps`);
