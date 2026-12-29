import { useEffect, useState } from 'react';
import type { Change, Finding } from './data.ts';
import { applyFix, runTest, type Result } from './run.ts';
import { Code, Words } from './text.tsx';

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

export function Proof({ change, finding, start = false }: { change: Change; finding: Finding; start?: boolean }) {
  const [before, setBefore] = useState<State>('ready');
  const [after, setAfter] = useState<State>('ready');
  const running = before === 'running' || after === 'running';
  const done = Array.isArray(after);

  async function run() {
    const wait = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450;
    const pause = () => new Promise((next) => setTimeout(next, wait));
    setAfter('ready');
    setBefore('running');
    const [first] = await Promise.all([runTest(change.code, finding.test), pause()]);
    setBefore(first);
    setAfter('running');
    const [second] = await Promise.all([runTest(applyFix(change.code, finding.fix), finding.test), pause()]);
    setAfter(second);
  }

  useEffect(() => { setBefore('ready'); setAfter('ready'); }, [change]);
  useEffect(() => { if (start) void run(); }, []);

  return (
    <div className="proof">
      <div className="claim">
        <div>
          <h3>{finding.title}</h3>
          <p><Words text={finding.why} /></p>
        </div>
        {change.needsNode
          ? <p className="note">This test sets a time zone, which browsers don’t allow. Here’s what happened when it ran in Node.</p>
          : <button type="button" className="main" onClick={run} disabled={running}>{done ? 'Run it again' : 'Run the test'}</button>}
      </div>
      <div className="sides" aria-live="polite">
        <section>
          <h4>On the pull request</h4>
          <Code text={finding.fix.map((edit) => edit.find).join('\n')} />
          {change.needsNode ? <div className="outcome fails"><strong>Fails</strong><span className="message">It names Wednesday, March 4</span></div> : <Outcome state={before} waiting="Not run yet" />}
        </section>
        <section>
          <h4>With the suggested fix</h4>
          <Code text={finding.fix.map((edit) => edit.replace).join('\n')} />
          {change.needsNode ? <div className="outcome passes"><strong>Passes</strong><span className="message">It names Thursday, March 5</span></div> : <Outcome state={after} waiting="Not run yet" />}
        </section>
      </div>
      <details>
        <summary>See the test it wrote</summary>
        <Code text={finding.test.code} />
      </details>
    </div>
  );
}
