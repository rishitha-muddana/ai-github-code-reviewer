## Summary

`current()` now reuses untouched children from the base instead of deep-copying them, which should be a good win on large unfrozen state. The shortcut holds for ordinary drafts but looks unsafe with nested `produce` calls.

## Issues

- **Snapshots can contain live drafts in nested `produce`.** The shortcut assumes base children never hold drafts, but when you call `produce` on a draft, `state.base_` is itself the outer draft:

  ```js
  produce({a: {b: {n: 1}, c: 0}}, outer => {
    outer.a.b.n = 2
    produce(outer.a, inner => {
      inner.c = 1
      const snap = current(inner)
      isDraft(snap.b) // true with this change
    })
  })
  ```

  Here `childValue` and `get(base, "b")` are the same outer draft, so it's returned as is instead of being snapshotted. It will then change with later edits and throw once the outer recipe finishes and revokes it. I traced this by reading rather than running it.

  Passing a plain object that contains a draft, like `produce({item: outer.a}, ...)`, hits the same path. At minimum, skip the shortcut when `state.base_` or `childValue` is a draft, and add the case above as a test. A draft buried deeper inside a plain base child would still get through, so decide whether that needs covering too.

## Suggestions

- Mention in the release notes that snapshots now share untouched objects with an unfrozen base. Anyone who mutates the result of `current()` could previously do that safely for these children, and would now be editing the base.
