import { useState } from 'react';
import { data, type Change } from './data.ts';
import { Proof } from './Proof.tsx';
import { Code, patchText, Review, Words } from './text.tsx';

const CODE = 'https://github.com/rishitha-muddana/ai-github-code-reviewer';
const { summary, changes, real } = data;
const first = changes.find((one) => one.id === 'pr-07')!;
const places: Record<string, string> = {
  'the change': 'You can see it in the changed lines',
  'another file': 'You have to open another file',
  'deep in a big change': 'It’s far down in a very big change',
};

type Row = { name?: string; bugs: number; january: number; asked: number; now: number };

function Bars({ title, now, rows }: { title: string; now: string; rows: Row[] }) {
  return (
    <figure className="bars">
      <figcaption>{title}</figcaption>
      <p className="legend"><span className="january">January’s version</span><span className="asked">January’s version asked someone to check</span><span className="now">{now}</span></p>
      {rows.map((row) => {
        const width = (n: number) => ({ width: `${(n / row.bugs) * 100}%` });
        return (
          <div key={row.name ?? title} className="group">
            {row.name && <h3>{row.name}</h3>}
            <div className="bar"><div className="track">{row.january > 0 && <i className="january" style={width(row.january)} />}{row.asked > 0 && <i className="asked" style={width(row.asked)} />}</div>
              <b>{row.january} of {row.bugs}{row.asked > 0 && <small>asked about {row.asked} more</small>}</b></div>
            <div className="bar"><div className="track"><i className="now" style={width(row.now)} /></div><b>{row.now} of {row.bugs}</b></div>
          </div>
        );
      })}
    </figure>
  );
}

function januaryVerdict(change: Change): [string, string] {
  if (change.january.falseAlarms.length) return ['bad', 'False alarm'];
  if (!change.bug) return ['good', 'Right, there’s no bug'];
  return { yes: ['good', 'Found it'], asks: ['unsure', 'Asked someone to check'], no: ['bad', 'Missed it'] }[change.january.found] as [string, string];
}

function Explorer() {
  const [id, setId] = useState('pr-22');
  const change = changes.find((one) => one.id === id)!;
  const [tone, verdict] = januaryVerdict(change);
  const groups = [...Object.keys(places).map((where) => [places[where], changes.filter((one) => one.where === where)] as const), ['No bug at all', changes.filter((one) => !one.bug)] as const];
  return (
    <div className="explorer">
      <label>Pull request
        <select value={id} onChange={(event) => setId(event.target.value)}>
          {groups.map(([name, list]) => <optgroup key={name} label={name}>{list.map((one) => <option key={one.id} value={one.id}>{one.title}</option>)}</optgroup>)}
        </select>
      </label>
      <p className="about"><Words text={change.description} /></p>
      <div className="pair">
        <section>
          <h3>What changed</h3>
          <div className="scroll"><Code text={patchText(change.patch)} diff /></div>
        </section>
        <section>
          <h3>January’s version <span className={`verdict ${tone}`}>{verdict}</span></h3>
          <div className="scroll"><Review text={change.january.review} /></div>
        </section>
      </div>
      <h3 className="new">New version {change.finding ? <span className="verdict good">Found and proven</span> : <span className="verdict good">Found nothing, which is right</span>}</h3>
      {change.finding ? <Proof key={change.id} change={change} finding={change.finding} /> : <p className="clean">{change.answer}</p>}
      {change.more.map((one) => <p key={one.title} className="also"><b>It also proved another real bug that I hadn’t noticed:</b> <Words text={one.why} /></p>)}
    </div>
  );
}

const Says = ({ text }: { text: string }) => (text === 'Found it.' ? null : <small>{text}</small>);

function RealBugs() {
  const word = { yes: ['good', 'Found it'], asks: ['unsure', 'Asked'], no: ['bad', 'Missed it'] } as const;
  const { bugs, january, now, rounds: [before, after] } = real.summary;
  return (
    <section className="wrap" id="real">
      <h2>On real bugs, it was nearly a tie</h2>
      <p className="lead">I made that exam up, so I also tried {bugs} changes from well-known projects. Each one added a bug that the project only fixed in November or December 2026, after this AI’s training ended.</p>
      <Bars title="Real bugs found" now="New version" rows={[{ bugs, january: january.found, asked: january.asked, now: now.found }]} />
      <p>There’s a reason for that. I found these bugs by tracing each fix back to the lines that caused it, so all of them are in the changed lines. Today’s AI is good at those, even with January’s simple approach.</p>
      <p>I also learned something. In the first {before.bugs}, the new version kept quiet about problems that are hard to show in a short test, like a memory leak. So I let it report those too, marked as not proven, and tried {after.bugs} new changes. It found {after.now.found}, and January’s found {after.january.found} and asked about {after.january.asked}. That’s too close to say the change helped.</p>
      <details className="more"><summary>See all {bugs}</summary>
        <div className="table"><table>
          <thead><tr><th scope="col">Project and bug</th><th scope="col">January’s version</th><th scope="col">New version</th></tr></thead>
          <tbody>{real.changes.map((one) => (
            <tr key={one.id}>
              <th scope="row"><b>{one.repo.split('/')[1]}</b><span><Words text={one.what} /></span>
                <span className="links"><a href={`https://github.com/${one.repo}/commit/${one.change}`}>The change</a><a href={`https://github.com/${one.repo}/commit/${one.fix}`}>The fix</a></span></th>
              <td data-who="January’s version"><span className={`verdict ${word[one.january.found][0]}`}>{word[one.january.found][1]}</span><Says text={one.january.says} /></td>
              <td data-who="New version"><span className={`verdict ${word[one.now.found][0]}`}>{word[one.now.found][1]}</span><Says text={one.now.says} /></td>
            </tr>))}</tbody>
        </table></div>
      </details>
      <p>I didn’t run any code from these projects, so this only shows what each version noticed. It doesn’t test the proof step.</p>
    </section>
  );
}

export function App() {
  return (
    <>
      <header>
        <div className="wrap">
          <nav><b>AI GitHub Code Reviewer</b><a href={CODE}>Code on GitHub</a></nav>
          <h1>This AI reviewer has to prove its point.</h1>
          <p className="lead">When it thinks it found a bug, it writes a test that should fail because of it, and a fix that should make the test pass. Then both really run. Anything it can’t prove is marked as not proven.</p>
          <div className="bench">
            <p className="which">A pull request for a cinema: <b>{first.title}</b></p>
            <Proof change={first} finding={first.finding!} />
          </div>
          <p className="aside">That button runs real code in your browser. On GitHub, the same thing happens when someone comments <code>/review</code>. <a href={`${CODE}/pull/3`}>See it on a real pull request</a>, where it found this bug and crossed it off once the fix was in.</p>
        </div>
      </header>

      <main>
        <section className="wrap" id="results">
          <h2>I built the first version in January. Then I put both to the test.</h2>
          <p className="lead">I hid {summary.bugs} bugs in {summary.changes} small pull requests. Both versions used the same AI, so the only difference is how each one works.</p>
          <Bars title="Bugs found, by where the bug hides" now="New version, proven" rows={Object.entries(places).map(([key, name]) => {
            const { bugs, january, januaryAsked, now } = summary.byPlace[key];
            return { name, bugs, january, asked: januaryAsked, now };
          })} />
          <p>January’s version only sends the changed lines, so it can’t see what the rest of the project expects. It also raised {summary.january.falseAlarms} false alarms. The new version opens the files it needs, and raised {summary.now.falseAlarms || 'none'}.</p>
        </section>

        <section className="look" id="exam">
          <div className="wrap">
            <h2>See all {summary.changes}</h2>
            <p className="lead">Pick one to compare what each version said. {summary.changes - summary.bugs} of them have no bug, to check for false alarms.</p>
            <Explorer />
          </div>
        </section>

        <RealBugs />

        <section className="wrap" id="how">
          <h2>What counts as proof</h2>
          <ol className="rules">
            <li><b>The test fails on the pull request.</b> If it passes, there’s nothing to show.</li>
            <li><b>The same test passes with the fix.</b> A test that fails because of a typo can’t get past this.</li>
            <li><b>The project’s own tests still pass.</b> So it can’t “fix” something the author did on purpose, as long as they tested it.</li>
          </ol>
          <p>Each test runs twice, so one that fails at random doesn’t count. Anything that misses a step is listed as not proven.</p>
        </section>

        <section className="wrap" id="safe">
          <h2>Why it’s split into four jobs</h2>
          <p className="lead">A pull request can hold anything, including code that steals keys and comments that tell the AI what to say. So no job gets everything.</p>
          <div className="table"><table className="jobs">
            <thead><tr><th scope="col">Job</th><th scope="col">Has the AI key</th><th scope="col">Runs their code</th><th scope="col">Can comment</th></tr></thead>
            <tbody>
              <tr><th scope="row">Start<span>Reads the pull request</span></th><td>No</td><td>No</td><td className="yes">Yes</td></tr>
              <tr><th scope="row">Think<span>Asks the AI</span></th><td className="yes">Yes</td><td>No</td><td>No</td></tr>
              <tr><th scope="row">Prove<span>Runs the tests</span></th><td>No</td><td className="yes">Yes</td><td>No</td></tr>
              <tr><th scope="row">Post<span>Writes the comment</span></th><td>No</td><td>No</td><td className="yes">Yes</td></tr>
            </tbody>
          </table></div>
        </section>

        <section className="wrap" id="limits">
          <h2>What this doesn’t show</h2>
          <ul className="limits">
            <li>Every finding in the exam was right the first time, so the proof step never had to reject one. The gain there came from reading the whole project.</li>
            <li>The exam projects are tiny, and I wrote the bugs with Claude’s help. Claude also played both reviewers, in separate sessions that never saw the answers.</li>
            <li>I tested one AI, Claude Opus 5.6. January’s version was built for a smaller, older one, so it probably did worse back then.</li>
            <li>I haven’t run it with a live OpenAI key yet. That part is tested against a stand-in, and the pull request above used an answer saved from the exam.</li>
            <li>A proven bug can still be a wrong guess about what the author wanted. A person should always decide.</li>
          </ul>
        </section>
      </main>

      <footer><div className="wrap"><p>Made by <a href="https://rishitha-muddana.github.io/">Rishitha Muddana</a>. <a href={CODE}>Code on GitHub</a>.</p></div></footer>
    </>
  );
}
