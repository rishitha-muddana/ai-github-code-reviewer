import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { ask, settings } from './ai.ts';
import { readAnswer } from './answer.ts';
import { writeComment } from './comment.ts';
import { GitHub } from './github.ts';
import { Look } from './look.ts';
import { MARK, recall } from './memory.ts';
import { merge } from './merge.ts';
import { describePull, fingerprint } from './prompt.ts';
import { passes, prove, type Commands, type Run } from './prove.ts';
import { readPull } from './pull.ts';
import { REASONS, type Answer, type Finding, type Proof, type Pull, type Remembered } from './types.ts';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    repo: { type: 'string' }, pull: { type: 'string' }, comment: { type: 'string' },
    code: { type: 'string', default: '.' }, folder: { type: 'string', default: '.' },
    base: { type: 'string', default: 'origin/HEAD' }, title: { type: 'string', default: '' },
    start: { type: 'string', default: 'start.json' }, answer: { type: 'string', default: 'answer.json' },
    proofs: { type: 'string', default: 'proofs.json' }, saved: { type: 'string' }, failed: { type: 'string' },
    'test-one': { type: 'string', default: 'node --test {file}' },
    'test-all': { type: 'string', default: 'npm test' },
    seconds: { type: 'string', default: '60' }, only: { type: 'string', default: '' },
  },
});

type Start = { title: string; description: string; base: string; head: string; older: Remembered[]; commentId?: number };
type Proofs = { proofs: Proof[]; older: Run[] };

const load = <T>(file: string) => JSON.parse(readFileSync(file, 'utf8')) as T;
const store = (file: string, data: unknown) => writeFileSync(file, JSON.stringify(data, null, 2));
const root = `${values.code}/${values.folder}`;
const commands: Commands = { testOne: values['test-one'], testAll: values['test-all'], seconds: Number(values.seconds) };
const github = () => new GitHub(values.repo!, process.env.GITHUB_TOKEN ?? '');

async function think(pull: Pull): Promise<Answer | null> {
  const look = new Look(root);
  const message = describePull(pull, look, commands.testOne);
  const notRead = () => [...pull.files.filter((file) => file.status !== 'deleted' && !look.opened.has(file.path)).map((file) => file.path), ...pull.outside];

  const file = values.saved && `${values.saved}/${fingerprint(pull, commands.testOne)}.json`;
  if (file && existsSync(file)) return load<Answer>(file);
  const ai = settings(process.env);
  if (!ai) return null;
  const findings = readAnswer(await ask(ai, look, message));
  return { model: ai.model, findings, notRead: notRead() };
}

async function proveAll(findings: Finding[], older: Remembered[]): Promise<Proofs> {
  const proven = older.filter((one) => one.reason === 'proven');
  const result: Proofs = { proofs: [], older: [] };
  for (const one of proven) result.older.push(await passes(root, one, commands));
  for (const finding of findings) result.proofs.push(await prove(root, finding, commands, proven));
  return result;
}

// The job that ran a stranger's code wrote this file, so check it before trusting it
function checkProofs(data: Proofs, findings: number, older: number): Proofs {
  const text = (value: unknown) => String(value ?? '').slice(-4000);
  if (data.proofs.length !== findings || data.older.length !== older) throw new Error("The test results don't match the findings");
  return {
    proofs: data.proofs.map((proof) => ({
      reason: Object.hasOwn(REASONS, proof.reason) ? proof.reason : 'bad-test',
      output: text(proof.output),
      repeats: Number.isInteger(proof.repeats) ? proof.repeats : undefined,
    })),
    older: data.older.map((run) => ({ ok: run.ok === true, output: text(run.output) })),
  };
}

const steps: Record<string, () => Promise<void>> = {
  // 1. Reads the pull request and what the last comment said. Runs nothing.
  async start() {
    const number = Number(values.pull);
    const pull = await github().pull(number);
    const mine = (await github().comments(number)).find((one) => one.body.includes(MARK) && one.user?.login === 'github-actions[bot]');
    if (values.comment) await github().react(Number(values.comment)).catch(() => {});
    store(values.start, {
      title: pull.title, description: pull.body ?? '', base: pull.base.sha, head: pull.head.sha,
      older: mine ? recall(mine.body) : [], commentId: mine?.id,
    } satisfies Start);
    if (!/^[0-9a-f]{7,64}$/.test(pull.head.sha)) throw new Error('GitHub sent a strange commit');
    const go = values.only !== 'older' || Boolean(mine);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `head=${pull.head.sha}\ngo=${go ? 'yes' : 'no'}\n`);
  },

  // 2. Asks the AI. Has the key, reads the code, runs nothing from it.
  async think() {
    const start = load<Start>(values.start);
    const answer = await think(readPull(root, start.base, start.head, start.title, start.description));
    store(values.answer, answer);
    console.log(answer ? `${answer.findings.length} to prove` : 'No AI key is set up');
  },

  // 3. Runs the tests. Runs code from the pull request, so it has no key and can't write to GitHub.
  async prove() {
    const start = load<Start>(values.start);
    const answer = existsSync(values.answer) ? load<Answer | null>(values.answer) : null;
    const result = await proveAll(answer?.findings ?? [], start.older);
    store(values.proofs, result);
    for (const proof of result.proofs) console.log(proof.reason);
  },

  // 4. Writes the comment. Can write to GitHub, never sees the code.
  async post() {
    const start = load<Start>(values.start);
    const answer = existsSync(values.answer) ? load<Answer | null>(values.answer) : null;
    const known = start.older.filter((one) => one.reason === 'proven').length;
    const proofs = checkProofs(load<Proofs>(values.proofs), answer?.findings.length ?? 0, known);
    const quick = values.only === 'older';
    if (quick && !start.older.length) return console.log('Nothing to update');
    const findings = merge(start.older, proofs.older, answer, proofs.proofs, start.head);
    const files = await github().pull(Number(values.pull)) as unknown as { changed_files: number };
    const note = answer || quick ? undefined
      : values.failed === 'true' ? "The AI couldn't be reached this time, so only earlier findings were checked."
        : 'No AI key is set up, so only earlier findings were checked.';
    await github().save(Number(values.pull), writeComment({
      repo: values.repo!, folder: values.folder, head: start.head, changed: files.changed_files, findings, answer, note,
    }), start.commentId);
  },

  // All of it on your own computer, printed instead of posted
  async review() {
    const pull = readPull(root, values.base, 'HEAD', values.title, '');
    const answer = await think(pull);
    if (!answer) throw new Error('Set OPENAI_API_KEY first');
    const { proofs } = await proveAll(answer.findings, []);
    const findings = merge([], [], answer, proofs, pull.head);
    console.log(writeComment({ repo: values.repo ?? 'your/project', folder: values.folder, head: pull.head, changed: pull.files.length, findings, answer })
      .replace(/<!-- .*? -->\n*/g, ''));
  },
};

const step = steps[positionals[0] ?? ''];
if (!step) {
  console.log(`Usage: node src/main.ts review --code <project> --base <branch>\n\nSteps for GitHub Actions: ${Object.keys(steps).slice(0, 4).join(', ')}`);
  process.exitCode = 1;
} else {
  await step();
}
