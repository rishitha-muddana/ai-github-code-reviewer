## Summary

Adds subtype wildcard support (`application/*`) to `accepts` and breaks quality ties by specificity. The approach is sound, but two header shapes now return a worse answer than before.

## Issues

- **`q=0` wildcards now match.** With `Accept: text/html, application/*;q=0`, `supports: ['application/json']` and `default: 'text/html'`, the loop reaches `application/*` and returns `application/json`, which the client explicitly refused. Before this change it returned the default. Unless `parseAccept` already drops `q=0` entries (not visible here), the loop should stop at `q === 0`.

- **A lower-q subtype wildcard beats a higher-q `*/*`.** `*/*` is skipped rather than resolved to the default, so `Accept: */*, text/*;q=0.1` with `supports: ['application/json', 'text/plain']` and `default: 'application/json'` now returns `text/plain` instead of the default. Returning `defaultSupport` when the loop reaches `*/*` or `*` fixes this. The specificity sort still puts exact and subtype matches first at equal q, so the new tests should keep passing.

## Suggestions

- Add a test for each of the two headers above. The current wildcard tests don't cover `q=0` or a `*/*` that outranks a subtype wildcard.
