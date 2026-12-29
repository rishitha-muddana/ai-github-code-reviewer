import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { inside, isSetup, isTest } from './paths.ts';
import type { Edit, Finding, Proof, Reason } from './types.ts';

export type Commands = { testOne: string; testAll: string; seconds: number };
export type Run = { ok: boolean; output: string };

// Runs a command with an empty environment, so code from a pull request finds nothing to steal
export function run(command: string, cwd: string, seconds: number): Promise<Run> {
  return new Promise((done) => {
    const child = spawn('sh', ['-c', command], {
      cwd,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { PATH: process.env.PATH, HOME: tmpdir(), CI: 'true', NO_COLOR: '1' },
    });
    let output = '';
    const keep = (data: Buffer) => { output = (output + data).slice(-20_000); };
    child.stdout.on('data', keep);
    child.stderr.on('data', keep);
    const timer = setTimeout(() => {
      output += `\nStopped after ${seconds} seconds`;
      try { process.kill(-child.pid!, 'SIGKILL'); } catch { /* It already ended */ }
    }, seconds * 1000);
    child.on('close', (code) => { clearTimeout(timer); done({ ok: code === 0, output }); });
    child.on('error', (error) => { clearTimeout(timer); done({ ok: false, output: String(error) }); });
  });
}

// Drops the temporary folder, the timings and Node's own lines, so what's left is about the bug
export function tidy(output: string): string {
  const noise = /^\s*(at .*node:internal.*|(ℹ|#) (tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) [\d.]+|duration_ms: .*|(Test|async startSubtest)\S* .*node:internal.*)$/;
  return output.replace(/[^\s('"]*\/review-\w{6}\//g, '').replace(/ \([\d.]+ms\)$/gm, '')
    .split('\n').flatMap((line) => !noise.test(line) ? [line] : line.endsWith('{') ? ['  {'] : []).join('\n')
    .replace(/\n\s*\n(\s*\n)+/g, '\n\n').trim().slice(-4000);
}

function copy(root: string): string {
  const to = mkdtempSync(join(tmpdir(), 'review-'));
  cpSync(root, to, { recursive: true, verbatimSymlinks: true, filter: (path) => !['.git', 'node_modules'].includes(basename(path)) || path === root });
  if (existsSync(join(root, 'node_modules'))) symlinkSync(join(root, 'node_modules'), join(to, 'node_modules'));
  return to;
}

function write(root: string, file: string, code: string): boolean {
  const full = inside(root, file);
  if (!full || !isTest(file) || existsSync(full)) return false;
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, code);
  return true;
}

export function applyFix(root: string, fix: Edit[]): boolean {
  for (const { file, find, replace } of fix) {
    const full = inside(root, file);
    if (!full || isTest(file) || isSetup(file) || !existsSync(full)) return false;
    const before = readFileSync(full, 'utf8');
    if (before.split(find).length !== 2) return false;
    writeFileSync(full, before.replace(find, () => replace));
  }
  return true;
}

const quote = (file: string) => `'${file.replaceAll("'", "'\\''")}'`;

async function twice(root: string, file: string, commands: Commands): Promise<{ ok: boolean | null; output: string }> {
  const command = commands.testOne.replaceAll('{file}', quote(file));
  const first = await run(command, root, commands.seconds);
  const second = await run(command, root, commands.seconds);
  return { ok: first.ok === second.ok ? first.ok : null, output: first.output };
}

// Does this test pass on the code as it is now? Used to see if an old bug is gone.
export async function passes(root: string, finding: Finding, commands: Commands): Promise<Run> {
  if (!finding.test) return { ok: false, output: '' };
  const now = copy(root);
  try {
    // The author may have added this very test since, so its name can be taken
    let file = finding.test.file;
    while (existsSync(join(now, file))) file = join(dirname(file), `again-${basename(file)}`);
    if (!write(now, file, finding.test.code)) return { ok: false, output: '' };
    const result = await twice(now, file, commands);
    return { ok: result.ok === true, output: tidy(result.output) };
  } finally {
    rmSync(now, { recursive: true, force: true });
  }
}

/*
  A finding is proven when all of this is true:
  1. its test fails on the pull request, twice
  2. with the fix, the same test passes, twice
  3. with the fix, the project's own tests still pass

  Only the fix is different between 1 and 2. So a test that fails for another reason, like a typo
  or a wrong import, can't get past 2. And a "fix" that undoes something the author meant to do
  can't get past 3, as long as the author wrote a test for it.
*/
export async function prove(root: string, finding: Finding, commands: Commands, older: Finding[] = []): Promise<Proof> {
  if (!finding.test) return { reason: 'no-test', output: '' };
  const now = copy(root);
  const fixed = copy(root);
  const result = (reason: Reason, output = ''): Proof => ({ reason, output: tidy(output) });
  try {
    const { file, code } = finding.test;
    if (!write(now, file, code)) return result('bad-test');
    const before = await twice(now, file, commands);
    if (before.ok === null) return result('random', before.output);
    if (before.ok) return result('no-failure', before.output);

    if (!finding.fix.length || !applyFix(fixed, finding.fix)) return result('bad-fix', before.output);
    const own = await run(commands.testAll, fixed, commands.seconds * 4);
    write(fixed, file, code);
    const after = await twice(fixed, file, commands);
    if (after.ok === null) return result('random', after.output);
    if (!after.ok) return result('still-fails', after.output);

    if (!own.ok) {
      // Only blame the fix if the tests passed without it
      const without = copy(root);
      const clean = await run(commands.testAll, without, commands.seconds * 4);
      rmSync(without, { recursive: true, force: true });
      if (clean.ok) return result('breaks-tests', own.output);
    }

    const proof = result('proven', before.output);
    for (const [i, old] of older.entries()) {
      if ((await passes(fixed, old, commands)).ok) { proof.repeats = i; break; }
    }
    return proof;
  } finally {
    rmSync(now, { recursive: true, force: true });
    rmSync(fixed, { recursive: true, force: true });
  }
}
