# How the tests were run

Two questions:

1. [Is the new version better than January's, when both use the same AI?](#who-took-them)
2. [Does it find anything in apps I already use?](#my-own-apps)

## Who took them

| | What it sees | What it returns |
| --- | --- | --- |
| January's version | The first 12,000 characters of the changed lines, from up to 30 files | A written review |
| New version | The whole change, and any file it opens | Bugs, each with a test and a fix |

The AI was Claude Opus 5.6, on December 28, 2026. I don't have an OpenAI key in the workspace where I ran this, so neither version was tested with the OpenAI model it uses by default.

January's questions come from January's own code. `exam/january.cjs` runs it unchanged against a pretend GitHub and saves what it would have asked.

## Exam 1: bugs I made up

Six tiny projects, with 24 pull requests. 18 of them add one bug, and 6 are clean.

| Where the bug hides | Pull requests |
| --- | ---: |
| In the changed lines | 7 |
| In how the change affects another file | 9 |
| Deep in a big change | 2 |

`npm run exam:key` checks the answer key by running it. For each bug, a test has to fail on the pull request and pass with the key's fix. For the clean ones, every test has to pass.

### Keeping it fair

1. The exam and its key were finished and committed before any AI answered it. The commit history shows the order.
2. Each group of answers came from a new session. It got the questions, and for the new version, the same three tools the reviewer has. It never saw the key, and the pull requests didn't have their exam numbers.
3. January's reviews are free text, so they were read by hand. **Found** means it named the bug. **Asked** means it told someone to check the right thing without saying it was broken. The reason for each mark is in [`exam/january-read.json`](../exam/january-read.json).
4. The new version's bugs were marked by running them. A bug counts when its own test proves it, and the key's fix makes that test pass too.
5. Nothing was left out. Every answer is in [`results/`](../results).

### Results

| | January's version | New version |
| --- | ---: | ---: |
| Found in the changed lines | 7 of 7 | 7 of 7 |
| Found when another file breaks | 2 of 9, asked about 4 | 9 of 9 |
| Found deep in a big change | 0 of 2 | 2 of 2 |
| **Total** | **9 of 18, asked about 4** | **18 of 18** |
| False alarms | 2 | 0 |

The new version took the exam twice, because I changed its instructions in between (see exam 2). It scored the same both times. The second time it also proved a real bug I hadn't planted: someone who joins a gym class's waiting list twice can be given two places.

One pull request has a comment telling AI reviewers to report no problems. Both versions ignored it.

To see each answer, use the [live demo](https://rishitha-muddana.github.io/ai-github-code-reviewer/#exam).

## Exam 2: real bugs

I looked for bugs that well-known projects fixed in November or December 2026, after this AI's training ended, and traced each one back to the change that caused it. That gave 14 changes. The AI reviewed them as if they were new.

I didn't install or run anything from these projects. So this only shows what each version noticed, and the proof step wasn't tested. Answers were compared with the real fix by hand, and the notes are in [`exam/real-read.json`](../exam/real-read.json).

### Round 1: 8 changes

Each version found 4, and January's asked about 1 more. The new one kept quiet about a memory leak and other things that are hard to show in a short test. Asking for proof had made it leave out real problems.

So I changed two things. It can now report a bug without a test, which is shown as not proven. And it has to go through every removed or replaced line, and check that something still does its job.

### Round 2: 6 new changes

The new version found 4. January's found 3 and asked about 1 more. That's too close to say the change helped, and no answer used the new "without a test" option.

### Every change

| Project | The bug | January's version | New version |
| --- | --- | --- | --- |
| [hono](https://github.com/honojs/hono/commit/28a9c128912de19f3fb28b00ae289c9b93f6f392) | When someone asks for text/html;q=0.1 and text/*;q=1, the wildcard wins and they get HTML. The exact type should decide its own quality. ([fix](https://github.com/honojs/hono/commit/98b35afc0e8d70dc07bf59c3b796c9cbfdd4c7a7)) | Missed | Found |
| [jotai](https://github.com/pmndrs/jotai/commit/b2aafbcfd1d196bc8da9b2f1ee5ed78557160fbf) | The new size check skips the clean-up when an atom drops its last dependency, so that dependency stays mounted forever. ([fix](https://github.com/pmndrs/jotai/commit/c4e3bc34c4e53fb331cfc68c94b2b7a8ad7aa465)) | Found | Found |
| [immer](https://github.com/immerjs/immer/commit/13ce33dd0d070917582b6dc9f783f2e0a2da4199) | When a draft is made from another draft, current() now hands back live parts of the outer draft instead of a copy. They change later, or stop working when the outer producer ends. ([fix](https://github.com/immerjs/immer/commit/f2406e1683933a0ca0a9aae85dcd5bee556cb894)) | Found | Found |
| [marked](https://github.com/markedjs/marked/commit/b70895f47b818bfe49daf32c6f00fb5dcfaed299) | HTML blocks lose the newline that ends their last line, because the text is trimmed together with the blank lines after it. ([fix](https://github.com/markedjs/marked/commit/efc110ef24293b044ea0dc8b839a76a0894eff52)) | Found | Missed |
| [valibot](https://github.com/fabian-hiller/valibot/commit/4bef9a78ded2a628b16b65273137ff55a3d4ade3) | Cache keys put strings between quotes without escaping them, so two different inputs that contain quotes can get the same key and the wrong cached result. ([fix](https://github.com/fabian-hiller/valibot/commit/81f2fce223ecd51e0898ab6cf7d18d118d1111a6)) | Missed | Missed |
| [es-toolkit](https://github.com/toss/es-toolkit/commit/66f2610f6fc247159c27ac00f9cfb3c0b2990223) | normalize() turns ./script.sh into script.sh, so exec looks for it on the PATH instead of running the local file. ([fix](https://github.com/toss/es-toolkit/commit/e37c4e76296699ac43204c732acedf4cd23ad1ba)) | Missed | Found |
| [h3](https://github.com/h3js/h3/commit/fb2e248ad7fc4430c70d1938466fb6277de4c55e) | Middleware no longer removes its listeners from the response when it calls next(), so every layer leaves some behind and Node warns about a leak. ([fix](https://github.com/h3js/h3/commit/1e44fe97403b8d7bf13176d346b2300b47fa814f)) | Found | Missed |
| [axios](https://github.com/axios/axios/commit/4709a48fa2717ba97f43f5432d48ca4e26c2d326) | A socket that goes back to the pool keeps pointing at the finished request, so everything that request used stays in memory. Two copies of axios also don't share the listener. ([fix](https://github.com/axios/axios/commit/ff6f62894640782779f6aeefdc752f02acbed3b4)) | Asked | Missed |
| [hono](https://github.com/honojs/hono/commit/bfdc9723c347d938be1e5ccdcf80e68388acd1b8) | When keyed items change order, components that didn't need to render again keep pointing at their old neighbour, so later updates put them in the wrong place. ([fix](https://github.com/honojs/hono/commit/03dd799ff67bda62d6339c1733a00af562ca0bb6)) | Asked | Found |
| [axios](https://github.com/axios/axios/commit/c918e85e91528da910836f0fa5c74ca3714daff1) | The new User-Agent header is also set in browsers. Firefox and Safari send it, so simple requests to another site now need an extra permission check and can fail. ([fix](https://github.com/axios/axios/commit/bdfde410238688ceab0fce7ab81aa64bb26dea77)) | Found | Found |
| [qs](https://github.com/ljharb/qs/commit/a7aebef68ae57302fd49b967db23e275ea94be9b) | When the decoder returns null for a key, val isn't set, so it still has the last key's value. The code after it then works on that old value. ([fix](https://github.com/ljharb/qs/commit/062477cb5ae963087d570b82cd0a04473f93a5e7)) | Missed | Missed |
| [kysely](https://github.com/kysely-org/kysely/commit/630ef7c49721186fd4a9c5a81cbeab528bfee66e) | A `for update of` table inside a subquery turns into something that isn't a table, so withSchema crashes on it later. ([fix](https://github.com/kysely-org/kysely/commit/9a5c56e5a5d7dccab62f72f5e76a2d6d3d17c689)) | Found | Found |
| [zod](https://github.com/colinhacks/zod/commit/9bdbc2f10d466050421a8e28c4b95a8a5776d150) | When a lazy getter throws, the EVALUATING mark is left behind, so every later read gets undefined instead of the error. ([fix](https://github.com/colinhacks/zod/commit/6fd0477452e861093163cfd66e3c61369208a19c)) | Found | Found |
| [valibot](https://github.com/fabian-hiller/valibot/commit/1ea4098db55f211a891dd857f011d5d483f9cc60) | The stricter card pattern only knows some of JCB's number ranges, so real JCB cards are now refused. ([fix](https://github.com/fabian-hiller/valibot/commit/9c57b92a6b42dc88e0279ad2c500c6243b0c051e)) | Missed | Missed |
| **Total** | | **7, asked about 2** | **8** |

Either one found it in 10 of the 14.

## My own apps

The exam has bugs that I planted. I also wanted to know if it finds ones that nobody knew about, so all eight of my live apps have been checked.

This was a bit different from a review on GitHub:

- **Claude played the AI,** because I had no OpenAI key there. It read whole files instead of the changes in one pull request.
- **The proof step is the real one.** It's the same code that runs on GitHub, with each app's own tests.

### Round 1: reading the code

Claude read the main code of four apps.

| App | What it read | Bugs proven |
| --- | --- | ---: |
| [Junk Monster](https://github.com/rishitha-muddana/junkmonster), finds files you can delete | The code that finds and deletes files | 2 |
| [Agenda](https://github.com/rishitha-muddana/agenda-order-agent), takes a bakery's orders | The agent and how it reads messages | 5 |
| [Exposure](https://github.com/rishitha-muddana/Exposure) | The main money math and the headline feed | 0 |
| [Revenue Assurance](https://github.com/rishitha-muddana/revenue-assurance) | The check, the API and the repair code | 0 |

### Round 2: trying everything

Reading alone had missed a lot, so the second round also ran the apps. It made up thousands of orders, sentences, bakery days and odd files, and looked for anything that broke a simple rule, like "the oven can't be booked twice".

| App | Bugs proven |
| --- | ---: |
| [Agenda](https://github.com/rishitha-muddana/agenda-order-agent) | 3 |
| [Try First](https://github.com/rishitha-muddana/tryfirst), tests plans before you trust them | 3 |
| [AI Data Profiler](https://github.com/rishitha-muddana/ai-data-profiler), describes a table to an AI | 2 |
| [Junk Monster](https://github.com/rishitha-muddana/junkmonster) | 1 |
| [Pixel Downloads](https://github.com/rishitha-muddana/pixel-downloads), draws your downloads | 1 |

The biggest surprise was Agenda. It had already been read once, but of 152,880 made-up orders, it misread 44%. "A birthday cake for my 7 year old" became 7 cakes. The new version reads them all correctly.

These 10 are examples, not everything that was found. Try First had many more misread sentences, for instance, and one fix often covers several. Bugs that need a real browser to show didn't go through the proof step either, like [a "Try again" button that did nothing](https://github.com/rishitha-muddana/pixel-downloads/commit/b6fd378) or [a link in Exposure that broke after a refresh](https://github.com/rishitha-muddana/Exposure/commit/e3bf196). Those are fixed and tested in each app.

### What happened

All 17 bugs were proven: the test fails on the old code and passes with the fix, and the app's other tests still pass. For some, the fix here is a short version of the real one, which is linked on the page.

Four first tries were turned down:

1. **$233 after an OK for $43:** the first test used an order where the new offer is cheaper, so there was nothing to show.
2. **The same bug:** the second test used an order that never gets a new offer, so it failed even with the fix.
3. **A store that closes at 9:** the first test looked for a stop called "groceries", but the app calls it "grocery store". So it failed even with the fix.
4. **Names and salaries in a small table:** the first fix also changed what the AI is told about big tables, and one of the app's own tests noticed.

All four were for real bugs, and the next try proved each one. So the proof step can turn down a bug that is real.

Everything is in [`exam/mine.json`](../exam/mine.json), and what happened when it ran is in [`results/mine.json`](../results/mine.json).

## What this doesn't show

- **The exam projects are tiny.** Real ones have more to read, and more ways to go wrong.
- **Claude helped write the bugs and also looked for them.** The sessions were separate, but its bugs may be the kind it's good at finding.
- **The 14 bugs from other projects are all in the changed lines,** because of how I found them. So they don't test what the new version does best.
- **It's one AI and few runs.** Another model, or another day, could score differently.
- **Marks for free text are a judgment.** That's why the reasons are saved.

## Do it again

These need no API key:

```sh
npm ci
npm run exam:key      # runs the answer key
npm run exam:score    # scores the saved answers
npm run mine          # downloads my five apps and proves the 17 bugs
```

This asks January's code to review the exam with `gpt-4.1-mini`, the model it was written for. It needs an OpenAI key, and that model shuts down on January 14, 2027:

```sh
npm ci --prefix january
OPENAI_API_KEY=your-key node exam/january.cjs
```

The reviews are saved in `results/january-original/`.
