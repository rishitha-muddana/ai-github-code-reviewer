### Summary

Makes the fetch adapter send `axios/<version>` as the default `User-Agent` and keeps any value the caller sets. It works for Node, but the header is applied in every environment, which is a problem for browser users.

### Issues

- **Default `User-Agent` is also set in browsers** (`lib/adapters/fetch.js`). The comment describes a Node-only problem, but there's no environment check. In browsers that let scripts set `User-Agent` (Firefox and Safari, for example), this replaces the real browser UA. It also adds a non-safelisted header to cross-origin requests, so simple GETs start triggering a preflight and fail if the server doesn't list `User-Agent` in `Access-Control-Allow-Headers`. Please limit the default to Node, or at least skip it in browser and web worker environments.

### Suggestions

None.
