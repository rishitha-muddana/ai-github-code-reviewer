## Summary

Introduces a `kHandled` marker so h3 knows when a Node handler has already written the response itself. Good direction, but it can report "handled" before the response is finished, and the updated tests only cover a synchronous `res.end()`.

## Issues

- **Responses can be ended too early.** `kHandled` becomes `new Response(null)`, which looks the same as a real empty response to the Node adapter. Two paths get there while the handler is still working:
  - A two-argument handler resolves as soon as it returns, so `(req, res) => { setTimeout(() => res.end("ok"), 10) }` is marked handled before it has written anything.
  - The `pipe` listener resolves when piping starts, so `stream.pipe(res)` is marked handled before the body has been sent.

  Unless srvx guards against this somewhere I can't see, clients would get an empty or truncated response. I'd resolve only on `finish` or `close`, and use the handler's return only if `res.writableEnded` is already true. Please add tests for a delayed `res.end()` and a piped stream.

- **Listeners are no longer removed after `next()`.** The old code called `res.off(...)`, but now each middleware leaves its `close`, `finish`, `pipe` and `error` listeners on the shared `res`. More than ten Node middlewares on one request will trigger `MaxListenersExceededWarning`. The leftover `error` listener also silently swallows later response errors, because its promise has already settled. Remove all four once the promise settles.

## Suggestions

- Call out in the PR description that values returned from Node handlers are now ignored. The tests had to change for this, and anyone relying on it will get an empty response instead of JSON, with no error.
