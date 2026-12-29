### Summary

Stops `withSchema` from adding the schema to table names in `for update of ...` and the other lock clauses, which Postgres rejects. The approach is right and all four lock modes are tested, but the rewritten node has the wrong shape and needs a small fix first.

### Issues

- **`table` is replaced with a bare identifier node** (`with-schema-transformer.ts`). `item.table` starts out as a schemable identifier (it has `.schema` and `.identifier`), but the new code sets it to the result of `transformIdentifier(...)`. That compiles to the right SQL once, but it breaks if the node goes through this transformer again: `item.table.schema` is undefined, so it reads `item.table.identifier`, which is now undefined too, and `transformIdentifier` should throw. This can happen when a `withSchema` query using `.forUpdate('pet')` is embedded as a subquery or CTE in another `withSchema` query. Keeping the wrapper fixes it:

  ```ts
  table: {
    ...item.table,
    identifier: this.transformIdentifier(item.table.identifier, queryId),
  },
  ```

  Please add a test for the nested case as well.

### Suggestions

- `testSql.skip` isn't used anywhere in this diff. Drop it unless something else needs it.
