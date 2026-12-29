### Summary

Adds cycle detection to `defineLazy` so recursive `z.lazy()` schemas stop recursing forever when resolving things like `optin`/`optout`. The approach makes sense, but there's an error-handling bug in the new caching, and the PR still has debugging leftovers and no test.

### Issues

- **A getter that throws leaves the property stuck** (`util.ts`, `defineLazy`). `value` is set to `EVALUATING` before `getter()` runs and is never reset if it throws. Every later read then looks like a cycle and returns `undefined`. For example, if a `z.lazy()` schema is touched before the schema it references is initialized, the first read throws a clear `ReferenceError`. After that, `innerType` is `undefined` for good, even once the reference is valid. Before this change, the next read would simply retry. Reset `value` when the getter throws, then rethrow.
- **No regression test.** The only repro is in `play.ts`, where the real `parse` call is commented out and the remaining `getter()` call asserts nothing. Please move a minimal recursive `z.lazy()` case into the test suite and revert `play.ts`.
- **Commented-out code in `$ZodLazy`.** The old `getter` caching attempt should be removed before this lands in core.

### Suggestions

- `undefined` results are no longer cached, so those getters re-run on every read. That's the usual value for `optin`, `optout` and `propValues`, so wrapped schemas will re-walk the chain each time. If this is deliberate, so that an `undefined` seen mid-cycle doesn't stick, add a short comment. Otherwise, track "computed" separately from the value.
