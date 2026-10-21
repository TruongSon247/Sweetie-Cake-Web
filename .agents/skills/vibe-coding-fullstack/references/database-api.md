# DB and API design

## Contents
1. Table design
2. Safe and efficient queries
3. Migrations
4. API contract
5. Response shape

## 1. Table design

- Every table has a primary key. Relations use real foreign keys; choose the delete behavior explicitly (RESTRICT, CASCADE, SET NULL) instead of the default.
- Use constraints so the DB protects its own data: `NOT NULL`, `UNIQUE`, `CHECK` (quantity >= 0, status in allowed list).
- Index columns often used to filter, join or sort. Do not index every column; each index slows writes.
- Choose correct types:
  - Money: exact decimal type or integer in the smallest unit (dong, cent). Never floating point.
  - Time: store in UTC, timezone-aware type if the DB supports it; convert to local time in the display layer.
  - Public identifiers: consider UUID or a random string instead of auto-increment if the id appears in URLs.
- Normalize just enough: avoid duplicating data, but do not split tables before needed.
- Consider `created_at`, `updated_at`; soft delete (`deleted_at`) only when restore or audit is truly needed, since every query must remember to filter it.
- With Postgres, enable Row-Level Security on per-user tables and write explicit policies. If the environment has skill `supabase-postgres-best-practices`, use it for performance and RLS.

## 2. Safe and efficient queries

- Always use parameterized queries or an ORM/query builder; never concatenate SQL from user data.
- Avoid N+1 queries: fetch related data with a join or batched query instead of looping per row.
- Paginate every list that can grow; never return a whole table.
- Use transactions for multi-step operations that must all succeed or all fail (order + stock deduction).
- Use `EXPLAIN` when a query seems slow, before adding an index.

## 3. Migrations

- Every schema change goes through a versioned migration kept in git.
- Do not edit a migration already applied elsewhere; create a new one.
- Breaking changes (drop/rename column) go in several steps: add new column, move data, change code, then drop the old column.
- With real data, remind the user to back up before running a migration.

## 4. API contract

- Paths use plural nouns, moderate nesting: `GET /orders`, `GET /orders/{id}`, `POST /orders`.
- Use correct methods and HTTP codes: 200/201 success, 400 bad data, 401 not logged in, 403 forbidden, 404 not found, 409 conflict, 422 business-invalid, 5xx server error.
- Validate input at the boundary (controller/route) with schema validation; never trust client data.
- Use one error format across the API; never expose stack traces, SQL or internal paths.
- Lists are paginated (`page`/`limit` or cursor) with clear filtering and sorting.
- Create operations may be sent twice (payment, order), so support an idempotency key or duplicate check.
- Check ownership on the server for each resource, not just "logged in".
- For contract-breaking changes, version (`/v1/...`) or stay backward compatible.

## 5. Response shape

Success:
```json
{ "success": true, "data": { "id": "ord_123", "status": "paid" }, "error": null }
```

Failure:
```json
{
  "success": false,
  "data": null,
  "error": { "code": "VALIDATION_ERROR", "message": "Invalid email", "fields": { "email": "Wrong format" } }
}
```

If the project already uses another format, keep the project's.
