// Saves the exam's answers under their question's fingerprint, so the workflow can use them without a key
import { mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Look } from '../src/look.ts';
import { describePull, fingerprint } from '../src/prompt.ts';
import { readPull } from '../src/pull.ts';
import { build, change, EXAM, ids } from './build.ts';

const to = join(EXAM, '../results/saved');
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
for (const id of ids) {
  const root = build(id);
  const { title, description } = change(id);
  const message = describePull(readPull(root, 'main', 'change', title, description), new Look(root), 'node --test {file}');
  const { model, findings, notRead } = JSON.parse(readFileSync(join(EXAM, '../results/new-2', `${id}.json`), 'utf8'));
  writeFileSync(join(to, `${fingerprint(message)}.json`), JSON.stringify({ model, findings, notRead, saved: 'answer saved from the exam' }, null, 2) + '\n');
}
console.log(`${ids.length} answers saved`);
