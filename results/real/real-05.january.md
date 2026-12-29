## Summary

Makes the schema cache config-aware, so the same input parsed with a different `lang` or `abortEarly` no longer returns the wrong cached result. The key design is solid apart from symbols. The diff I have cuts off partway through `cache.test.ts`, so I haven't seen any changes to `cache.ts`.

## Issues

- **All symbol inputs share one cache entry.** `key()` returns the constant `'symbol'` for every symbol and ignores the config. With `cache(symbol())`, parsing `Symbol('a')` and then `Symbol('b')` would return the dataset for `Symbol('a')`, so the caller gets the wrong value back. Failed parses have the same problem, including across different `lang` or `abortEarly` settings.

  This is only safe if `cache()` treats `'symbol'` as "don't cache", which I can't confirm from here. If it does, returning `undefined` from `key()` would make that much harder to miss. If it doesn't, symbols need to bypass the cache. In both cases, please add a test at the `cache()` level with two different symbols, since the current one only checks the sentinel string.

## Suggestions

- `quick-lru` is removed from `package.json`, but I don't see a lockfile change in the part of the diff I have. Worth confirming it's included, since a frozen install in CI would fail without it.
