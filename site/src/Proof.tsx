import { useState } from 'react';
import type { Finding } from './data.ts';
import { runTest, type Result } from './run.ts';
import { Code, moveLeft, Words } from './text.tsx';

type State = 'ready' | 'running' | Result[];

function Outcome({ state, waiting }: { state: State; waiting: string }) {
  if (state === 'ready') return <p className="outcome">{waiting}</p>;
  if (state === 'running') return <p className="outcome">Running…</p>;
  const bad = state.find((one) => !one.ok);
  return (
    <div className={`outcome ${bad ? 'fails' : 'passes'}`}>
      <strong>{bad ? 'Fails' : 'Passes'}</strong>
      <span className="message">{bad ? bad.message : 'Everything the test expects is true'}</span>
    </div>
  );
}

type Test = Finding['test'];
type Saved = { note: string; before: string; after: string };
type Props = {
  finding: Finding;
  code: Record<string, string>;
  // The files that the fix changes, ready to run
  fixed: Record<string, string>;
  // The test without its types, when it was written in TypeScript
  test?: Test;
  names?: [string, string];
  // What happened in Node, for a test that a browser can't run
  saved?: Saved;
};

// What the fix takes out and what it puts in, without a last line that stays the same
function sides(fix: Finding['fix']) {
  const both = fix.map((edit) => [edit.find, edit.replace].map((text) => text.replace(/\n$/, '').split('\n')));
  for (const [was, now] of both) if (was.length > 1 && now.length > 1 && was.at(-1) === now.at(-1)) { was.pop(); now.pop(); }
  return [0, 1].map((side) => both.map((edit) => moveLeft(edit[side].join('\n'))).join('\n…\n'));
}

export function Proof({ finding, code, fixed, test = finding.test, names = ['On the pull request', 'With the suggested fix'], saved }: Props) {
  const [before, setBefore] = useState<State>('ready');
  const [after, setAfter] = useState<State>('ready');
  const running = before === 'running' || after === 'running';
  const done = Array.isArray(after);
  const [was, now] = sides(finding.fix);

  async function run() {
    const wait = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450;
    const pause = () => new Promise((next) => setTimeout(next, wait));
    setAfter('ready');
    setBefore('running');
    const [first] = await Promise.all([runTest(code, test), pause()]);
    setBefore(first);
    setAfter('running');
    const [second] = await Promise.all([runTest({ ...code, ...fixed }, test), pause()]);
    setAfter(second);
  }

  return (
    <div className="proof">
      <div className="claim">
        <div>
          <h3>{finding.title}</h3>
          <p><Words text={finding.why} /></p>
        </div>
        {saved
          ? <p className="note">{saved.note}</p>
          : <button type="button" className="main" onClick={run} disabled={running}>{done ? 'Run it again' : 'Run the test'}</button>}
      </div>
      <div className="sides" aria-live="polite">
        <section>
          <h4>{names[0]}</h4>
          <Code text={was} />
          {saved ? <div className="outcome fails"><strong>Fails</strong><span className="message">{saved.before}</span></div> : <Outcome state={before} waiting="Not run yet" />}
        </section>
        <section>
          <h4>{names[1]}</h4>
          <Code text={now} />
          {saved ? <div className="outcome passes"><strong>Passes</strong><span className="message">{saved.after}</span></div> : <Outcome state={after} waiting="Not run yet" />}
        </section>
      </div>
      <details>
        <summary>See the test it wrote</summary>
        <Code text={finding.test.code} />
      </details>
    </div>
  );
}
