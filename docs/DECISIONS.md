# Why it's built this way

Each choice, what it's for and what it costs.

## It has to prove bugs

**Why:** AI can sound sure and be wrong. A test that fails settles it, and nobody has to take the AI's word.

**The cost:** Some real bugs can't be shown in a short test. When I tried it on real projects, asking for proof made the AI leave those out. So now it can report them without a test, and they're listed as not proven.

A test can also pick a bad example. In one of my own apps, two tests for a real bug were turned down before the third one proved it.

## A failing test isn't enough

A test can fail because of a typo. So the same test also has to pass with the suggested fix, and only the fix is different between the two runs.

A "fix" could also undo something the author did on purpose. So the project's own tests have to pass with the fix in. That only works if the author wrote a test for it.

Each new test runs twice, to catch ones that fail at random.

## The AI can look around

**Why:** The changed lines don't show what else depends on them. Half of the bugs in my exam break something in another file. January's version found 2 of those 9, and this one found all 9.

**The cost:** More questions to the AI, so each review takes longer and costs more.

It can only list, open and search files. It can't run anything or leave the project folder.

## Four jobs

A pull request can hold code that steals keys, and text that tells the AI what to say. No job has the key, runs the code and writes to GitHub at the same time. The job that runs the code has no key, and can only read from GitHub.

The code still runs on GitHub's machines with internet access. It has nothing secret to send, apart from the pull request itself.

**The cost:** Time. The demo review took a minute and a half, even with a saved answer. Most of that was machines starting up.

## The comment remembers

The reviewer keeps its findings inside its own comment, where readers don't see them. So there's no database, and nothing to host.

On a new push, it runs the old tests again. If one passes now, the bug is fixed. January's version forgot everything between reviews.

## Asking for a review

It only starts when someone comments `/review`. I kept that from January. Reviews on every push get noisy, and people stop reading them.

## No packages

The reviewer uses only what comes with Node.js. That's less to update, and there's no outside code in the job that holds the key.

**The cost:** I wrote a few things that a package would have done, such as talking to GitHub.

## Saved answers

The answers from the exam are saved in `results/saved`. When a pull request has exactly the same change, the reviewer uses the saved answer. That's how the demo works without a key, and its comment says so. The tests still really run.

## A live demo without a server

The demo runs each test in your browser, on the same files. For my own apps, that's the real code from just before each fix. One of the 18 tests in the exam needs Node.js for time zones, so it shows a saved result, and says so.

## What I'd do next

1. Run it with a live OpenAI key and measure the cost of a review.
2. When a test is turned down, tell the AI why and let it try again. That's how the $233 bug in my own app got proven.
3. Try pull requests from forks, and projects that don't use JavaScript.
