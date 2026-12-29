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

<a href="https://rishitha-muddana.github.io/ai-github-code-reviewer/"><img src="docs/images/demo.gif" width="860" alt="The reviewer says a cinema's gate code uses the wrong seat. Its test fails on the pull request, expecting S1-C4 and getting S1-B2. With the suggested fix, the same test passes."></a>

</div>

AI reviewers are quick to say "this could break". Someone then has to find out if it's true.

This one does that part too. Comment `/review` on a pull request, and for each bug it finds, it writes a test that should fail because of the bug and a fix that should make the test pass. Then both really run. Anything it can't prove is marked as not proven.

I built the first version in January 2026. It's still here, in [`january/`](january), so I could test the two against each other.

## Demo

- **[Run the tests in your browser](https://rishitha-muddana.github.io/ai-github-code-reviewer/).** The live demo has all 24 pull requests from the exam, and what each version said about them.
- **[See it on a real pull request](https://github.com/rishitha-muddana/ai-github-code-reviewer/pull/3).** It proved the bug, then crossed it off when the fix was pushed. To see the first version of its comment, open the "edited" menu.

## Results

Both versions used the same AI, so the only difference is how each one works.

### On bugs I made up, it's a big step up

I hid 18 bugs in 24 small pull requests. The other 6 have no bug, to check for false alarms.

| | January's version | New version |
| --- | ---: | ---: |
| Bugs found | 9 of 18, and asked about 4 more | **18 of 18** |
| Bugs proven with a test | None, it can't | **18 of 18** |
| False alarms | 2 | **0** |

January's version only sees the changed lines, so it struggles when the change breaks something in another file. There it found 2 of 9.

### On real bugs, it was nearly a tie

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
exam/                24 pull requests, the answer key and the scoring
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
```

None of these need an API key. GitHub Actions runs the first two on every push.

To run the site, use `cd site`, `npm ci` and `npm run dev`.

## Limits

- **I haven't run it with a live OpenAI key yet.** That part is tested against a stand-in. The [demo pull request](https://github.com/rishitha-muddana/ai-github-code-reviewer/pull/3) used an answer saved from the exam, and then really ran the tests.
- **The proof step hasn't had to reject anything.** Every finding in the exam was right the first time. The gain there came from reading the whole project.
- **The exam projects are tiny,** and I wrote the bugs with Claude's help. Claude also played both reviewers, in separate sessions that never saw the answers.
- **I tested one AI,** Claude Opus 5.6. January's version was built for a smaller, older one, so it probably did worse back then.
- **Some bugs can't be shown in a short test,** like a memory leak. Those are listed as not proven.
- **A proven bug can still be a wrong guess** about what the author wanted. A person should always decide.
- **It needs tests that run from one command.** I've only tried it on JavaScript projects, and on pull requests from the same repository, not from forks.

## Documentation

- [How it was tested](docs/TEST.md)
- [Why it's built this way](docs/DECISIONS.md)
- [January's README](january/README.md)

## License

[MIT](LICENSE)

Made by [Rishitha Muddana](https://rishitha-muddana.github.io/).
