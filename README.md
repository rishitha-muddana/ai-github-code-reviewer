<div align="center">

<img src="site/public/icon.svg" width="88" alt="">

# AI GitHub Code Reviewer

**An AI code reviewer that has to prove its point.**

[**Live demo**](https://rishitha-muddana.github.io/ai-github-code-reviewer/) · [On a real pull request](https://github.com/rishitha-muddana/ai-github-code-reviewer/pull/3) · [Results](#results) · [Add it to your repository](#add-it-to-your-repository) · [How it works](#how-it-works) · [Documentation](#documentation)

<a href="https://github.com/rishitha-muddana/ai-github-code-reviewer/actions/workflows/checks.yml"><img alt="Checks" src="https://github.com/rishitha-muddana/ai-github-code-reviewer/actions/workflows/checks.yml/badge.svg"></a>
<img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white">
<img alt="Node.js 22 or later" src="https://img.shields.io/badge/Node.js-22%2B-5FA04E?logo=nodedotjs&logoColor=white">
<img alt="GitHub Actions" src="https://img.shields.io/badge/GitHub_Actions-2088FF?logo=githubactions&logoColor=white">
<img alt="No dependencies" src="https://img.shields.io/badge/dependencies-none-5122CC">

<a href="https://rishitha-muddana.github.io/ai-github-code-reviewer/"><img src="docs/images/demo.gif" width="860" alt="The reviewer says that Agenda, a bakery app, can take a payment and never make the order. Its test fails before the fix, expecting delivered and getting booked. After the fix, the same test passes."></a>

</div>

I build a lot of apps on my own, and nobody else checks my code. An AI can, but AI reviewers are quick to say "this could break", and then someone has to find out if it's true.

This one does that part too. For each bug it finds, it writes a test that should fail because of the bug and a fix that should make the test pass. Then both really run. Anything it can't prove is marked as not proven.

**It has proven 17 real bugs in my own live apps**, and all of them are fixed now. On GitHub, it starts when someone comments `/review` on a pull request.

I built the first version in January 2026. It's still here, in [`january/`](january), so I could test the two against each other.

## Demo

- **[Run the tests in your browser](https://rishitha-muddana.github.io/ai-github-code-reviewer/).** The live demo has the 17 bugs from my apps, and all 24 pull requests from the exam.
- **[See it on a real pull request](https://github.com/rishitha-muddana/ai-github-code-reviewer/pull/3).** It proved the bug, then crossed it off when the fix was pushed. To see the first version of its comment, open the "edited" menu.

## Results

### In my own apps, it proved 17 real bugs

All five were already live. [Junk Monster](https://rishitha-muddana.github.io/junkmonster/) finds files you can delete, [Agenda](https://rishitha-muddana.github.io/agenda-order-agent/) is an AI agent that takes a bakery's orders, [Try First](https://rishitha-muddana.github.io/tryfirst/) tests plans before you trust them, [Pixel Downloads](https://rishitha-muddana.github.io/pixel-downloads/) is a browser extension, and [AI Data Profiler](https://rishitha-muddana.github.io/ai-data-profiler/) describes a table to an AI without showing it any rows.

| App | The bug | |
| --- | --- | --- |
| [Junk Monster](https://github.com/rishitha-muddana/junkmonster) | A file and its only copy can both end up in the trash | [Fix](https://github.com/rishitha-muddana/junkmonster/commit/d4cdf2f) |
| [Junk Monster](https://github.com/rishitha-muddana/junkmonster) | It says “this is your last one” when it isn’t | [Fix](https://github.com/rishitha-muddana/junkmonster/commit/d4cdf2f) |
| [Junk Monster](https://github.com/rishitha-muddana/junkmonster) | It can miss a copy on Windows | [Fix](https://github.com/rishitha-muddana/junkmonster/commit/f428f99) |
| [Agenda](https://github.com/rishitha-muddana/agenda-order-agent) | A paid order never gets made | [Fix](https://github.com/rishitha-muddana/agenda-order-agent/commit/86e7725) |
| [Agenda](https://github.com/rishitha-muddana/agenda-order-agent) | It spends $233 after an OK for $43 | [Fix](https://github.com/rishitha-muddana/agenda-order-agent/commit/86e7725) |
| [Agenda](https://github.com/rishitha-muddana/agenda-order-agent) | It bakes with ingredients that haven’t arrived | [Fix](https://github.com/rishitha-muddana/agenda-order-agent/commit/86e7725) |
| [Agenda](https://github.com/rishitha-muddana/agenda-order-agent) | It reads “two hundred cookies” as 2 | [Fix](https://github.com/rishitha-muddana/agenda-order-agent/commit/a8208fe) |
| [Agenda](https://github.com/rishitha-muddana/agenda-order-agent) | It reads “maybe 24 cookies” as May 24 | [Fix](https://github.com/rishitha-muddana/agenda-order-agent/commit/a8208fe) |
| [Agenda](https://github.com/rishitha-muddana/agenda-order-agent) | It reads “a cake for my 7 year old” as 7 cakes | [Fix](https://github.com/rishitha-muddana/agenda-order-agent/commit/4737b03) |
| [Agenda](https://github.com/rishitha-muddana/agenda-order-agent) | It books the same oven time twice | [Fix](https://github.com/rishitha-muddana/agenda-order-agent/commit/4bfce34) |
| [Agenda](https://github.com/rishitha-muddana/agenda-order-agent) | It promises the same ingredients to two customers | [Fix](https://github.com/rishitha-muddana/agenda-order-agent/commit/4bfce34) |
| [Try First](https://github.com/rishitha-muddana/tryfirst) | It thinks a store that “closes at 9” closed in the morning | [Fix](https://github.com/rishitha-muddana/tryfirst/commit/2ce9993) |
| [Try First](https://github.com/rishitha-muddana/tryfirst) | It counts “twenty-five boxes” as 5 | [Fix](https://github.com/rishitha-muddana/tryfirst/commit/e0ed149) |
| [Try First](https://github.com/rishitha-muddana/tryfirst) | It gives the couch’s size to the boxes | [Fix](https://github.com/rishitha-muddana/tryfirst/commit/9c8e1b1) |
| [Pixel Downloads](https://github.com/rishitha-muddana/pixel-downloads) | It still counts a file after you cancel it | [Fix](https://github.com/rishitha-muddana/pixel-downloads/commit/b6fd378) |
| [AI Data Profiler](https://github.com/rishitha-muddana/ai-data-profiler) | In a small table, it gives everyone’s name and salary to the AI | [Fix](https://github.com/rishitha-muddana/ai-data-profiler/commit/3ef107f) |
| [AI Data Profiler](https://github.com/rishitha-muddana/ai-data-profiler) | It only hides names written with A to Z | [Fix](https://github.com/rishitha-muddana/ai-data-profiler/commit/9eccb10) |

Each one has a test that fails on the old code and passes with the fix. Four first tries were turned down: three had a bad test, and one had a fix that broke the app's own tests.

I haven't connected a live OpenAI key yet, so Claude looked for the bugs and wrote these tests and fixes. The reviewer's proof step then ran them. The first 7 came from reading the code of Junk Monster and Agenda. The other 10 came from checking all my apps again, this time with thousands of random orders, sentences and files too. `npm run mine` proves them all again on the real code.

That check also found bugs that need a real browser to show, like a "Try again" button that did nothing. Those are fixed and tested in each app, but they didn't go through this proof step, so they aren't in the 17.

### Against January's version, it's a big step up

Both versions used the same AI here, so the only difference is how each one works.

I hid 18 bugs in 24 small pull requests. The other 6 have no bug, to check for false alarms.

| | January's version | New version |
| --- | ---: | ---: |
| Bugs found | 9 of 18, and asked about 4 more | **18 of 18** |
| Bugs proven with a test | None, it can't | **18 of 18** |
| False alarms | 2 | **0** |

January's version only sees the changed lines, so it struggles when the change breaks something in another file. There it found 2 of 9.

### On other people's bugs, it was nearly a tie

I also tried 14 changes from well-known projects, such as axios, zod and hono. Each one added a bug that the project only fixed in November or December 2026, after this AI's training ended.

| | January's version | New version |
| --- | ---: | ---: |
| Real bugs found | 7 of 14, and asked about 2 more | 8 of 14 |

All of these bugs are in the changed lines, and today's AI is good at those even with January's simple approach. I didn't run any code from these projects, so this doesn't test the proof step.

[How the tests were run](docs/TEST.md), with every bug and answer.

## Add it to your repository

You need an [OpenAI API key](https://platform.openai.com/api-keys) and tests that run from the command line.

**1. Save the key.** In your repository, go to **Settings → Secrets and variables → Actions** and add a secret named `OPENAI_API_KEY`.

**2. Add this file** as `.github/workflows/review.yml`:

```yaml
name: Review
on:
  issue_comment:
    types: [created]
  pull_request:
    types: [synchronize]

permissions: {}

jobs:
  review:
    # The owner, a member or a collaborator typed /review, or someone pushed to a pull request
    if: >-
      (github.event_name == 'pull_request' && !github.event.pull_request.head.repo.fork) ||
      (github.event_name == 'issue_comment' && github.event.issue.pull_request && startsWith(github.event.comment.body, '/review') &&
      contains(fromJSON('["OWNER", "MEMBER", "COLLABORATOR"]'), github.event.comment.author_association))
    permissions: { contents: read, pull-requests: write }
    concurrency: { group: 'review-${{ github.event.issue.number || github.event.pull_request.number }}' }
    uses: rishitha-muddana/ai-github-code-reviewer/.github/workflows/review.yml@master
    with:
      pull: ${{ github.event.issue.number || github.event.pull_request.number }}
      comment: ${{ format('{0}', github.event.comment.id) }}
      only: ${{ github.event_name == 'pull_request' && 'older' || '' }}
      setup: npm ci
      test-one: node --test {file}
      test-all: npm test
    secrets:
      OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

**3. Comment `/review`** on a pull request.

Change the last three settings under `with` to match your project. For Vitest, `test-one` is `npx vitest run {file}`.

> [!IMPORTANT]
> The code in the pull request is sent to OpenAI, along with any other files the AI opens. Check that you're allowed to share it.

### Or try it on your own computer

You need [Node.js](https://nodejs.org) 22.18 or later. There's nothing to install.

```sh
git clone https://github.com/rishitha-muddana/ai-github-code-reviewer.git
cd ai-github-code-reviewer
OPENAI_API_KEY=your-key npm run -s review -- --code ../your-project --base main
```

It compares your latest commit with `main` and prints the review. It also runs your project's tests, so only use it on code you trust.

### Settings

| In the workflow | On your computer | What it does | If you leave it out |
| --- | --- | --- | --- |
| `test-one` | `--test-one` | Runs one test file. `{file}` becomes its path. | `node --test {file}` |
| `test-all` | `--test-all` | Runs every test | `npm test` |
| `setup` | | Runs first, such as `npm ci` | Nothing |
| `folder` | `--folder` | Where the project is, if it's not at the top | `.` |
| `model` | `AI_MODEL` | Which AI to use | `gpt-6-luna` |

## How it works

```mermaid
flowchart LR
  A(["/review"]) --> B["Start<br>reads the pull request"]
  B --> C["Think<br>AI reads the project,<br>writes tests and fixes"]
  C --> D["Prove<br>runs the tests"]
  D --> E["Post<br>writes one comment"]
```

1. **Start.** Reads the pull request and what the last review said.
2. **Think.** The AI gets the change, and can list, open and search the rest of the project.
3. **Prove.** Each test has to pass three checks:
   - it fails on the pull request
   - it passes with the fix
   - with the fix in, the project's own tests still pass
4. **Post.** Writes one comment and keeps it up to date.

Each new test runs twice, so one that fails at random doesn't count.

When someone pushes a new commit, the old tests run again. If one passes now, the bug is crossed off. That takes no AI, so it's free.

### Keeping it safe

A pull request can hold anything, including code that steals keys and comments that tell the AI what to say. So no job gets everything:

| Job | Has the AI key | Runs their code | Can comment |
| --- | :---: | :---: | :---: |
| Start | No | No | **Yes** |
| Think | **Yes** | No | No |
| Prove | No | **Yes** | No |
| Post | No | No | **Yes** |

Only the owner, members and collaborators can ask for a review. [Why it's built this way](docs/DECISIONS.md) explains each choice and what it costs.

## What was wrong with January's version

I ran January's code against a pretend GitHub before replacing it, and found these problems:

- It stopped after 12,000 characters or 30 files, and didn't say so.
- When the AI failed, the error replaced a good review.
- After 30 comments, it lost its own comment and posted a new one every time.
- It accepted messages from anyone, not just GitHub.
- Editing or deleting an old `/review` started another review.

The first three now have tests. The last two went away with the server, because the new version runs on GitHub Actions.

The model it used, `gpt-4.1-mini`, also shuts down on January 14, 2027.

## Project structure

```text
src/                 The reviewer
test/                Its tests
.github/workflows/   The four jobs, the checks and the site
demo/                A small cinema project to try it on
exam/                24 pull requests, the answer key and the scoring, and the bugs from my apps
results/             Every answer from both versions, and the scores
site/                The live demo, in React and TypeScript
january/             The first version, unchanged
docs/                How it was tested and why it's built this way
```

Start with [`src/main.ts`](src/main.ts) for the steps and [`src/prove.ts`](src/prove.ts) for the proof.

## Testing

```sh
npm ci
npm test              # the reviewer's own tests
npm run exam:key      # proves that every planted bug is real, and the clean ones are clean
npm run exam:score    # scores the saved answers again
npm run mine          # downloads my five apps and proves the 17 bugs again
```

None of these need an API key. The last one also needs Python with `duckdb` and `pytest`, and skips one app without them. GitHub Actions runs the first two on every push.

To run the site, use `cd site`, `npm ci` and `npm run dev`.

## Limits

- **I haven't run it with a live OpenAI key yet.** That part is tested against a stand-in. Claude looked for the bugs in my apps, and the [demo pull request](https://github.com/rishitha-muddana/ai-github-code-reviewer/pull/3) used an answer saved from the exam. The tests really ran in both.
- **In the exam, the proof step never had to reject anything.** Every finding was right the first time, so the gain there came from reading the whole project. In my own apps, it turned down four tries.
- **"Not proven" doesn't mean "not a bug".** All four were for real bugs. The test or the fix was wrong.
- **The exam projects are tiny,** and I wrote the bugs with Claude's help. Claude also played both reviewers, in separate sessions that never saw the answers.
- **I tested one AI,** Claude Opus 5.6. January's version was built for a smaller, older one, so it probably did worse back then.
- **Some bugs can't be shown in a short test,** like a memory leak. Those are listed as not proven.
- **A proven bug can still be a wrong guess** about what the author wanted. A person should always decide.
- **It needs tests that run from one command.** I've tried it on JavaScript and TypeScript, and on one Python app. I haven't tried it on pull requests from forks.

## Documentation

- [How it was tested](docs/TEST.md)
- [Why it's built this way](docs/DECISIONS.md)
- [January's README](january/README.md)

## License

[MIT](LICENSE)

Made by [Rishitha Muddana](https://rishitha-muddana.github.io/).
