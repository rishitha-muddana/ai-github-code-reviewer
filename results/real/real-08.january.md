## Summary

Replaces the per-request socket `error` listener with a single listener per socket that tracks the active request, which fixes the listener buildup on keep-alive connections (#10780). The change is small and well targeted, and it looks good to merge from what I can see. The diff I have cuts off partway through the last socket-error test.

## Issues

None blocking. The ownership check in `clearCurrentReq` correctly stops a late `close` from an old request from clearing the new one.

## Suggestions

- The memory leak test returns early when `global.gc` isn't available, so it shows as passed without checking anything. Use `it.skipIf(typeof global.gc !== 'function')` so it's reported as skipped, or run that suite with `--expose-gc`.

- Check that `close` actually fires on requests wrapped by `follow-redirects`. As far as I remember, the wrapper doesn't forward it on normal completion. If so, an idle pooled socket keeps a reference to its last request until it's reused or closed. That's limited to one request per socket, so it isn't a blocker, but clearing the reference when the response ends would avoid it.
