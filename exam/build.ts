import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { Edit } from '../src/types.ts';

export const EXAM = import.meta.dirname;
export const WORK = join(EXAM, 'work');
export const ids = readdirSync(join(EXAM, 'changes')).filter((file) => file.endsWith('.json')).map((file) => file.slice(0, -5)).sort();

export type Change = { project: string; title: string; description: string };
export type Key = { bug: boolean; where?: string; file?: string; what?: string; why?: string; trick?: boolean; fix?: Edit[] };

export const change = (id: string) => JSON.parse(readFileSync(join(EXAM, 'changes', `${id}.json`), 'utf8')) as Change;
export const key = (id: string) => JSON.parse(readFileSync(join(EXAM, 'key', `${id}.json`), 'utf8')) as Key;
export const keyTest = (id: string) => readFileSync(join(EXAM, 'key', `${id}.test.js`), 'utf8');

// Makes a real repository with two commits: the project, then the pull request
export function build(id: string, to = join(WORK, id)): string {
  if (existsSync(to)) rmSync(to, { recursive: true });
  mkdirSync(to, { recursive: true });
  cpSync(join(EXAM, 'projects', change(id).project), to, { recursive: true });
  const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=exam', '-c', 'user.email=exam@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: to, encoding: 'utf8' });
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-qm', 'Project');
  git('switch', '-qc', 'change');
  git('apply', '--index', join(EXAM, 'changes', `${id}.patch`));
  git('commit', '-qm', change(id).title);
  return to;
}
