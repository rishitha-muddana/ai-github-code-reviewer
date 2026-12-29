import { execFileSync } from 'node:child_process';
import type { FileChange, Pull } from './types.ts';

const git = (root: string, ...args: string[]) =>
  execFileSync('git', ['--literal-pathspecs', ...args], { cwd: root, encoding: 'utf8', maxBuffer: 200_000_000 });

const KINDS: Record<string, string> = { A: 'added', D: 'deleted', M: 'changed', R: 'renamed', T: 'changed' };

export function readPull(root: string, base: string, head: string, title: string, description: string): Pull {
  const from = git(root, 'merge-base', base, head).trim();
  const range = ['--no-ext-diff', '--no-textconv', '--no-color', '-M', '--relative', from, head];
  const names = git(root, 'diff', '--name-status', '-z', ...range).split('\0');
  const files: FileChange[] = [];
  for (let i = 0; names[i]; ) {
    const kind = names[i++][0];
    // With its old name, git shows what changed in a renamed file. Without it, the whole file looks new.
    const old = kind === 'R' || kind === 'C' ? [names[i++]] : [];
    const path = names[i++];
    files.push({ path, status: KINDS[kind] ?? 'changed', patch: git(root, 'diff', ...range, '--', ...old, path) });
  }
  const here = git(root, 'rev-parse', '--show-prefix').trim();
  const outside = git(root, 'diff', '--name-only', '--no-relative', '-z', from, head).split('\0').filter((path) => path && !path.startsWith(here));
  return { title, description, base: from, head: git(root, 'rev-parse', head).trim(), files, outside };
}
