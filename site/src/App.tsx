import { useState } from 'react';
import { data, type App as MyApp, type Bug, type Change } from './data.ts';
import { Proof } from './Proof.tsx';
import { applyFix } from './run.ts';
import { Code, patchText, Review, Words } from './text.tsx';

const CODE = 'https://github.com/rishitha-muddana/ai-github-code-reviewer';
const { mine, summary, changes, real } = data;
const all = mine.flatMap((app) => app.bugs.map((bug) => ({ app, bug })));
const first = all.find(({ bug }) => bug.title === 'A paid order never gets made')!;
const inTimeZone = { note: 'This test sets a time zone, which browsers don’t allow. Here’s what happened when it ran in Node.', before: 'It names Wednesday, March 4', after: 'It names Thursday, March 5' };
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
          <div className="scroll" tabIndex={0}><Review text={change.january.review} /></div>
        </section>
      </div>
      <h3 className="new">New version {change.finding ? <span className="verdict good">Found and proven</span> : <span className="verdict good">Found nothing, which is right</span>}</h3>
      {change.finding ? <Proof key={change.id} finding={change.finding} code={change.code} fixed={applyFix(change.code, change.finding.fix)} saved={change.needsNode ? inTimeZone : undefined} /> : <p className="clean">{change.answer}</p>}
      {change.more.map((one) => <p key={one.title} className="also"><b>It also proved another real bug that I hadn’t noticed:</b> <Words text={one.why} /></p>)}
    </div>
  );
}

const Mine = ({ app, bug }: { app: MyApp; bug: Bug }) => (
  <Proof finding={bug} code={app.code} test={bug.run?.test} fixed={bug.run?.fixed ?? {}} saved={bug.saved} names={['Before the fix', 'After the fix']} />
);

function MyBugs() {
  const [title, setTitle] = useState(all[0].bug.title);
  const { app, bug } = all.find((one) => one.bug.title === title)!;
  return (
    <section className="look" id="mine">
      <div className="wrap">
        <h2>All {all.length} were in apps that people could already use</h2>
        <p className="lead">Pick one and run its test. It uses the app’s real code, from before the fix.</p>
        <div className="explorer">
          <label>Bug
            <select value={title} onChange={(event) => setTitle(event.target.value)}>
              {mine.map((one) => <optgroup key={one.id} label={`${one.name}, ${one.about}`}>{one.bugs.map((each) => <option key={each.title} value={each.title}>{each.title}</option>)}</optgroup>)}
            </select>
          </label>
          <Mine key={title} app={app} bug={bug} />
          <p className="links"><a href={app.site}>Open {app.name}</a><a href={`https://github.com/${app.repo}/commit/${bug.fixedIn}`}>See the fix</a></p>
          {bug.turnedDown.length > 0 && (
            <div className="also">
              <p><b>{bug.turnedDown.length === 1 ? 'The first try for this bug was' : `The first ${bug.turnedDown.length} tries for this bug were`} turned down.</b> The AI was sure about the bug, but it hadn’t proven it yet:</p>
              <ul>{bug.turnedDown.map((one) => <li key={one.why}>{one.why}</li>)}</ul>
              <p>The next try proved it. So “not proven” can also mean that the test or the fix was wrong.</p>
            </div>
          )}
        </div>
        <p className="after">All {all.length} are fixed now. I haven’t connected a live OpenAI key yet, so Claude looked for the bugs and wrote these tests and fixes, and the reviewer’s proof step ran them. The first 7 came from reading the code of two apps. The rest came from checking all my apps again, this time with thousands of random orders, sentences and files too.</p>
        <p className="gap">That check also found bugs that need a real browser to show, like a “Try again” button that did nothing. Those are fixed and tested in each app, but they didn’t go through this proof step, so they aren’t counted here.</p>
      </div>
    </section>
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
          <h1>An AI code reviewer that has to prove its point.</h1>
          <p className="lead">I build a lot of apps on my own, and nobody else checks my code. So I built a reviewer that can’t just say something is broken. It has to show it, with a test that fails and a fix that makes it pass. It has proven {all.length} real bugs in my live apps.</p>
          <div className="bench">
            <p className="which">Found in <b>{first.app.name}</b>, {first.app.about}</p>
            <Mine {...first} />
          </div>
          <p className="aside">That button runs the app’s real code in your browser. The reviewer works on GitHub too: comment <code>/review</code> on a pull request, and it answers there. <a href={`${CODE}/pull/3`}>See an example</a>.</p>
        </div>
      </header>

      <main>
        <MyBugs />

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
            <li>Every finding in the exam was right the first time, so the proof step never had to reject one there. That gain came from reading the whole project.</li>
            <li>The exam projects are tiny, and I wrote the bugs with Claude’s help. Claude also played both reviewers, in separate sessions that never saw the answers.</li>
            <li>I tested one AI, Claude Opus 5.6. January’s version was built for a smaller, older one, so it probably did worse back then.</li>
            <li>I haven’t run it with a live OpenAI key yet. Claude looked for the bugs in my apps and wrote the tests and fixes, and the reviewer’s proof step ran them. The example pull request used an answer saved from the exam.</li>
            <li>A proven bug can still be a wrong guess about what the author wanted. A person should always decide.</li>
          </ul>
        </section>
      </main>

      <footer><div className="wrap"><p>Made by <a href="https://rishitha-muddana.github.io/">Rishitha Muddana</a>. <a href={CODE}>Code on GitHub</a>.</p></div></footer>
    </>
  );
}
