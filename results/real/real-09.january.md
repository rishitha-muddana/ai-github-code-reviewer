### Summary

Small, targeted fix for keyed rows ending up in the wrong place when they update in the same tick as a reorder. The last child now gets its next-sibling pointer refreshed instead of keeping a stale one, and the reorder cases are well covered.

### Issues

None blocking from what I can see in the diff.

### Suggestions

- In every new test the list is the only thing in `root`, so `node.nN` should always be empty and `p.nN = undefined` would probably pass too. One case with a sibling after the wrapper (for both `<ul>` and the fragment) would cover the value you're actually propagating. It would also confirm that the last row inside a `<ul>` is fine pointing at a node outside it.
- The `!prevNode.s` guard looks like it leaves a skipped last child with its old pointer. Could you try the `['x', 'a', 'c']` → `['a', 'c', 'x']` case with a `memo`'d `Row`? If `x` is skipped by the list render and then runs its own `setCount`, it may still hit the original bug. I haven't run this, and it wouldn't be a regression from this PR.
