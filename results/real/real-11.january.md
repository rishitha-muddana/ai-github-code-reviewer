### Summary

Keys that a custom decoder maps to `null` are now dropped instead of being written under a literal `"null"` key, so they no longer collide with a real `null=` param. The change is small and looks good to merge.

### Issues

None.

### Suggestions

- Add a case with no `=`, e.g. `null=1&ToNull`. It goes through the other branch and relies only on the second `key !== null` check, which the current test doesn't cover.
- A decoder that returns `undefined` for a key still produces an `"undefined"` key. If that should be dropped too, it's a quick change to both checks. If `null` is meant to be the only skip signal, it's fine as is.
