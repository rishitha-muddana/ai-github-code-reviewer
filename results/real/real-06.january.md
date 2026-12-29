## Summary

Adds an `exec` helper and `ExecError` to `es-toolkit/server`, with docs in four languages that are clear and consistent with each other. The diff I have cuts off at the start of the spec file and doesn't include `src/server/exec.ts`, so this covers the documented API only and isn't a sign-off on the code.

## Issues

- **The implementation still needs a review.** I can't approve without seeing `exec.ts` and the rest of the tests. The part I'd look at first is `stdin`: if the child exits before reading all of it, the write can fail with `EPIPE`, and without an `error` handler on `child.stdin` that would crash the caller's process.

- **Behavior is undefined when the process is killed by a signal.** `exitCode` is documented as `number | null`, but the docs only say `exec` throws on a non-zero exit code. If a child is killed from outside (out of memory, for example), it isn't clear whether the caller gets an `ExecError` or a normal result with `exitCode: null`. Resolving normally would make a killed process look like a success under the default settings. I'd expect it to throw. Please settle this, document it and add a test.

## Suggestions

- Exclude `stdio` from the `spawnOptions` type, e.g. `Omit<SpawnOptions, 'stdio'>`. Passing `stdio: 'inherit'` leaves `child.stdout` and `child.stderr` as `null`, which defeats the capture this function promises.
